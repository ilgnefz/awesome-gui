#!/usr/bin/env python3
"""抓取 data/frameworks.json 里所有 GitHub 仓库的 star 数，写入 data/stars.json。

用途：给站点一份「首屏就有数字」的快照，避免访客刚打开页面时全部显示 —，
      同时绕开浏览器端匿名调用 GitHub API 的 60 次/小时限流。

注意：frameworks.json 是「结构骨架」（不含文案），但保留 repo 字段；
      仓库列表与界面语言无关，所以本脚本无需读取 data/i18n/ 下任何文件。

用法：
    python scripts/fetch_stars.py              # 抓取并写入 data/stars.json
    python scripts/fetch_stars.py --dry-run    # 只打印结果，不写文件

认证（可选但强烈建议）：
    GITHUB_TOKEN=xxx python scripts/fetch_stars.py
    GitHub Actions 里会自动提供 GITHUB_TOKEN，无需额外配置 secrets。
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
FRAMEWORKS = DATA_DIR / "frameworks.json"
SNAPSHOT = DATA_DIR / "stars.json"


GITHUB_SLUG = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")


def collect_repos() -> tuple[list[str], list[str]]:
    """返回 (要抓的 GitHub owner/repo, 跳过的不适用地址)。

    repo 允许写完整 URL（GitLab / Gitee / Codeberg 等），这些平台没有 GitHub
    Star，抓过去只会 404，所以直接跳过——卡片上本来也不显示 Star。
    """
    doc = json.loads(FRAMEWORKS.read_text(encoding="utf-8"))
    repos: list[str] = []
    skipped: list[str] = []
    for language in doc.get("languages", []):
        for fw in language.get("frameworks", []):
            repo = str(fw.get("repo") or "").strip()
            if not repo:
                continue
            if not GITHUB_SLUG.match(repo):
                if repo not in skipped:
                    skipped.append(repo)
                continue
            if repo not in repos:
                repos.append(repo)
    return repos, skipped


def fetch_stars(repo: str, token: str | None) -> int:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "awesome-gui-star-bot",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(
        "https://api.github.com/repos/" + repo, headers=headers
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        payload = json.load(response)
    stars = int(payload["stargazers_count"])
    return stars


def load_old_snapshot() -> dict[str, int]:
    if not SNAPSHOT.exists():
        return {}
    try:
        doc = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
        return {k: int(v) for k, v in doc.get("repos", {}).items()}
    except (json.JSONDecodeError, ValueError, TypeError):
        return {}


def main() -> int:
    dry_run = "--dry-run" in sys.argv
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    repos, skipped = collect_repos()
    print(f"共 {len(repos)} 个 GitHub 仓库，认证方式：{'GITHUB_TOKEN' if token else '匿名（60 次/小时）'}")
    for repo in skipped:
        print(f"  跳过非 GitHub 仓库：{repo}")

    fresh: dict[str, int] = {}
    failed: list[tuple[str, str]] = []
    for index, repo in enumerate(repos, 1):
        try:
            fresh[repo] = fetch_stars(repo, token)
            print(f"  [{index}/{len(repos)}] {repo}: {fresh[repo]}")
        except (urllib.error.URLError, urllib.error.HTTPError, KeyError,
                ValueError, TimeoutError, OSError) as exc:
            failed.append((repo, str(exc)))
            print(f"  [{index}/{len(repos)}] {repo}: 获取失败（{exc}）", file=sys.stderr)
        time.sleep(0.08)  # 温和一点，别把 API 打满

    # 失败的仓库保留上一次的数值，避免快照里数字突然消失
    merged = {**load_old_snapshot(), **fresh}
    snapshot = {
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "repos": dict(sorted(merged.items())),
    }

    if dry_run:
        print("--dry-run：未写入文件。")
    else:
        SNAPSHOT.write_text(
            json.dumps(snapshot, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )
        print(f"已写入 {SNAPSHOT.relative_to(ROOT)}（{len(merged)} 个仓库）")

    if failed:
        print(f"警告：{len(failed)} 个仓库本次未取到数值，已保留旧值。", file=sys.stderr)
    # 只在「一个都没取到」且不是 dry-run 时报错，避免偶发失败让工作流变红
    return 1 if not fresh and not dry_run else 0


if __name__ == "__main__":
    raise SystemExit(main())
