#!/usr/bin/env python3
"""把 data/languages/*.json 与 data/meta.json 合并成 data/frameworks.json。

改完任何语言源文件后都要跑一遍：

    python scripts/build_data.py

合并时自动按字母排序：
  - 语言：按 name（不区分大小写），同名再按 id
  - 框架：按 name（不区分大小写），同名再按 id
  - name 里的 # 排在字母与 + 之后，所以 C 家族读作 C → C++ → C#

data/frameworks.json 是生成物，不要直接编辑；改源文件后重新运行本脚本。
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from icon_tone import find_icon, tone_for

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
LANG_DIR = DATA_DIR / "languages"
META_FILE = DATA_DIR / "meta.json"
OUTPUT = DATA_DIR / "frameworks.json"
ICON_DIR = ROOT / "assets" / "icons"
INDEX_HTML = ROOT / "index.html"
SITE_URL = "https://ilgnefz.github.io/awesome-gui/"


def sort_key(name: str, identifier: str) -> tuple[str, str]:
    # '#' 映射到最高位字符，让 C# 排在 C++ 之后（C → C++ → C#）
    return (name.casefold().replace("#", "\uffff"), identifier)


def normalize_license(value) -> str:
    """license 可以写字符串，也可以写数组。

    多个许可统一用「 / 」连接（如 MIT / Apache-2.0 / GPL-3.0）。
    加号只当文字的一部分，所以 GPL-2.0 + Classpath Exception 不会被拆开。
    """
    items = value if isinstance(value, list) else [value]
    seen: set[str] = set()
    ordered: list[str] = []
    for item in items:
        for part in str(item or "").split(" / "):
            part = part.strip()
            key = part.casefold()
            if part and key not in seen:
                seen.add(key)
                ordered.append(part)
    return " / ".join(ordered)


def attach_icon_tone(framework: dict) -> None:
    """给本地图标算一个 iconTone（light / dark），前台据此在会隐身的主题里翻转。

    源文件里手写 "iconTone": "light" / "dark" 覆盖判断结果，写 "none" 关掉翻转。
    """
    explicit = framework.get("iconTone")
    if isinstance(explicit, str):
        value = explicit.strip().lower()
        if value in ("light", "dark"):
            framework["iconTone"] = value
            return
        if value == "none":
            framework.pop("iconTone", None)
            return
    framework.pop("iconTone", None)

    icon = str(framework.get("icon") or "").strip()
    if not icon or "/" in icon or icon.lower().startswith(("http://", "https://")):
        return
    path = find_icon(ICON_DIR, icon)
    if path is None:
        return
    tone = tone_for(path)
    if tone:
        framework["iconTone"] = tone


def build_skeleton() -> dict:
    """返回合并后的骨架，不写文件（供校验脚本比对生成物）。

    每种语言分区各写各的框架条目；一个框架支持多种语言，就在每个对应语言的
    data/languages/<lang>.json 里各放一份完整条目。构建只做排序、许可规范化和
    图标明暗推断，不生成镜像、不写 languages / primaryLanguage 字段。
    """
    if not META_FILE.is_file():
        raise SystemExit(f"缺少 {META_FILE.relative_to(ROOT)}")
    sources = sorted(LANG_DIR.glob("*.json"))
    if not sources:
        raise SystemExit(f"缺少 {LANG_DIR.relative_to(ROOT)}/*.json")

    meta = json.loads(META_FILE.read_text(encoding="utf-8"))
    languages = []
    for path in sources:
        language = json.loads(path.read_text(encoding="utf-8"))
        for framework in language.get("frameworks", []):
            if "license" in framework:
                framework["license"] = normalize_license(framework.get("license"))
            attach_icon_tone(framework)
        language["frameworks"] = sorted(
            language.get("frameworks", []),
            key=lambda fw: sort_key(str(fw.get("name", "")), str(fw.get("id", ""))),
        )
        languages.append(language)

    languages.sort(key=lambda lang: sort_key(str(lang.get("name", "")), str(lang.get("id", ""))))
    return {"meta": meta, "languages": languages}


def count_frameworks(skeleton: dict) -> tuple[int, int]:
    """返回 (唯一框架数, 出现在多个语言分区的框架数)，按 id 去重。"""
    where: dict[str, set[str]] = {}
    for language in skeleton["languages"]:
        lang_id = str(language.get("id", ""))
        for framework in language["frameworks"]:
            where.setdefault(str(framework.get("id", "")), set()).add(lang_id)
    return len(where), sum(1 for langs in where.values() if len(langs) > 1)


def _replace_block(text: str, name: str, content: str, indent: str = "  ") -> str:
    pattern = rf"(<!-- SEO:{name}-START -->)[\s\S]*?(<!-- SEO:{name}-END -->)"
    replacement = lambda m: f"{m.group(1)}\n{content}\n{indent}{m.group(2)}"
    result, count = re.subn(pattern, replacement, text, count=1)
    if count != 1:
        raise SystemExit(f"index.html 缺少 SEO:{name} 标记块")
    return result


def write_seo(skeleton: dict) -> None:
    """生成搜索引擎可索引的静态目录与元信息（随 frameworks.json 一起更新）。

    静态目录放在 <main> 内，作为渐进增强：爬虫或禁用 JS 的浏览器能看到完整内容，
    正常访问时 app.js 的 render() 会清空 <main> 并渲染交互界面，视觉不受影响。
    """
    total, _ = count_frameworks(skeleton)
    meta = skeleton["meta"]
    zh = json.loads((DATA_DIR / "i18n" / "zh-CN.json").read_text(encoding="utf-8"))
    en = json.loads((DATA_DIR / "i18n" / "en.json").read_text(encoding="utf-8"))
    description = html.escape((zh.get("meta") or {}).get("description") or "Awesome GUI frameworks index", quote=True)
    description_en = (en.get("meta") or {}).get("description") or "A GUI framework index grouped by programming language."

    # ---------- <head>：canonical / Open Graph / JSON-LD ----------
    structured = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Awesome GUI Frameworks",
        "description": description_en,
        "url": SITE_URL,
        "inLanguage": "zh-CN",
        "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": total,
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": index,
                    "name": f"{lang.get('name', '?')} GUI frameworks",
                    "item": f"{SITE_URL}#lang-{lang.get('id', '')}",
                }
                for index, lang in enumerate(skeleton["languages"], start=1)
            ],
        },
    }
    head = "\n".join([
        f'  <link rel="canonical" href="{SITE_URL}">',
        '  <meta property="og:type" content="website">',
        '  <meta property="og:site_name" content="Awesome GUI Frameworks">',
        '  <meta property="og:title" content="Awesome GUI Frameworks">',
        f'  <meta property="og:description" content="{description}">',
        f'  <meta property="og:url" content="{SITE_URL}">',
        f'  <meta property="og:image" content="{SITE_URL}assets/og-image.png">',
        '  <meta name="twitter:card" content="summary_large_image">',
        '  <script type="application/ld+json">',
        "  " + json.dumps(structured, ensure_ascii=False, indent=2).replace("\n", "\n  "),
        '  </script>',
    ])

    # ---------- <main>：静态可索引目录 ----------
    lines = [
        '      <div id="seo-index">',
        '        <h2>Awesome GUI Frameworks</h2>',
        f'        <p>{description}</p>',
    ]
    for lang in skeleton["languages"]:
        lines.append(f'        <section id="seo-lang-{html.escape(str(lang.get("id", "")), quote=True)}">')
        lines.append(f'          <h3>{html.escape(str(lang.get("name", "?")))}</h3>')
        lines.append('          <ul>')
        for framework in lang.get("frameworks", []):
            name = html.escape(str(framework.get("name", "?")))
            repo = str(framework.get("repo") or "").strip()
            if re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repo):
                lines.append(f'            <li><a href="https://github.com/{html.escape(repo, quote=True)}" rel="nofollow">{name}</a></li>')
            else:
                lines.append(f'            <li>{name}</li>')
        lines.append('          </ul>')
        lines.append('        </section>')
    lines.append('      </div>')
    index = "\n".join(lines)

    page = INDEX_HTML.read_text(encoding="utf-8")
    page = _replace_block(page, "HEAD", head, "  ")
    page = _replace_block(page, "INDEX", index, "        ")
    INDEX_HTML.write_text(page, encoding="utf-8")

    # ---------- 站点级文件 ----------
    lastmod = str(meta.get("updated") or "")
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n",
        encoding="utf-8",
    )
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sitemap += f"  <url>\n    <loc>{SITE_URL}</loc>\n"
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", lastmod):
        sitemap += f"    <lastmod>{lastmod}</lastmod>\n"
    sitemap += "    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n"
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")


def main() -> int:
    skeleton = build_skeleton()
    OUTPUT.write_text(json.dumps(skeleton, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_seo(skeleton)
    total, multi = count_frameworks(skeleton)
    names = " · ".join(lang.get("name", "?") for lang in skeleton["languages"])
    print(f"已生成 {OUTPUT.relative_to(ROOT)}：语言 {len(skeleton['languages'])} · 框架 {total} · 多语言 {multi}")
    print(f"语言顺序：{names}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
