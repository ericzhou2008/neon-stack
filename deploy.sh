#!/bin/zsh
# 一键：提交本地改动并推到 GitHub
# 前提：GitHub Pages / Cloudflare Pages / EdgeOne 都已「连接这个仓库」并开启自动部署
# 之后只要执行: ./deploy.sh
# 或带说明: ./deploy.sh "更新首页"

set -e
cd "$(dirname "$0")"

MSG="${1:-update site $(date '+%Y-%m-%d %H:%M')}"

if [[ -z "$(git status --porcelain)" ]]; then
  echo "没有要提交的改动。若只想重新触发远端部署，可执行: git commit --allow-empty -m \"chore: redeploy\" && git push"
  exit 0
fi

git add -A
git status
git commit -m "$MSG"
git push

echo ""
echo "已推送到 GitHub。三个平台会各自自动部署（约几十秒～几分钟）："
echo "  • GitHub Pages : https://ericzhou2008.github.io/neon-stack/"
echo "  • Cloudflare   : 控制台 → Workers & Pages → 你的项目 → Deployments"
echo "  • EdgeOne      : 控制台 → 对应 Git 项目 → 部署记录"
echo ""
echo "本地无需再拖 ZIP；改 HTML 后只需再跑一次 ./deploy.sh"
