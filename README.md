# 玄関の鍵が開かない — 独立自托管版

原站 https://kagi-803.bloomy-vine-2763.chatgpt.site/ 的静态镜像（已去掉 Cloudflare 注入脚本，无任何外链依赖）。

## 本地预览
```bash
cd /root/workspace/kagi-site
python3 -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/
```

## 部署
整个目录就是纯静态站点，直接上传到任意静态托管即可：
- GitHub Pages / Cloudflare Pages / Vercel / Netlify：发布目录选本目录，无需构建
- 或丢到任何 nginx / OpenResty 的 web 根目录

注意：.mp4 需要服务器支持 Range（nginx 默认支持；Python http.server 也支持）。

## 改成自己的站
- 页面标题：`index.html` 里的 `<title>` 和 `#name`（竖排大标题）
- 分享文案：`game.js` 里的 `resultText` 拼接处（约第 440 行）
- 章节名/地名：`game.js` 的 `route` 数组（第一夜…803号室）
