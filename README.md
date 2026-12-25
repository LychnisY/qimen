# 观象 · 奇门命盘

可离线使用的奇门排盘网页。下载仓库后，直接用浏览器打开 `index.html` 即可使用，无需安装 Node.js。单独下载这个 HTML 文件也可以运行。

支持公历、农历、四柱反查，提供阴盘命理和时家拆补两种模式。点击九宫可查看星门、暗干、刑迫墓等详情。点击大运可展开流年并高亮落宫。

![大运与流年](cycles.png)

## 数据和设置

- 默认按北京时间排盘。可选择出生地或输入经度估算真太阳时。四柱反查可能有多个候选时段。
- 默认按网页对照方式排运，可切换为按性别顺逆。具体差异见[核对记录](verification.md)。
- 保存的命盘仅存放在当前浏览器。复制和导出的 JSON 包含出生信息与笔记，分享前请检查内容。[示例数据](example.json)
- 本工具仅供传统文化学习与研究使用。

## 本地开发

在 Node.js 24 环境下运行以下命令。浏览器测试需要已安装的 Chrome。

```sh
npm ci
npm run build
npm test
npm run test:browser
```

`engine.js` 与 `fortune.js` 负责计算，`template.html`、`style.css`、`app.js` 和 `extras.js` 负责界面。修改源码后请重新构建并一起提交 `index.html`。

项目使用 3meta、lunar-javascript 和 tmap-citycoordinate，依赖版本见 package-lock.json，相关许可说明随离线文件提供。
