# 霓虹栈

静态笔记站：iOS（Objective-C / Swift）与 Flutter 知识总结、面试问答。

## 本地打开

用任意静态服务器或直接打开 `index.html`（部分浏览器对 `file://` 预取有限制，主题仍可用）。

```bash
cd neon-stack
python3 -m http.server 8080
# 浏览器访问 http://127.0.0.1:8080/
```

## 目录

| 路径 | 内容 |
|------|------|
| `index.html` | 总入口 |
| `tutorial-*.html` / `topics/` | iOS 教程与专题 |
| `flutter/` | Flutter 分区 |
| `flutter/three-trees.html` | 三棵树权威正文 |
| `flutter/interview/` | 面试题库（一章一页） |
| `flutter-notes/` | 分阶段笔记 |
| `assets/site.css` · `assets/site.js` | 全站样式与主题 |

主题键：`localStorage['neon-stack-theme']` = `light` | `dark`。

旧路径 `flutter-senior-interview.html`、`flutter-three-trees.html` 会跳转到新地址。
