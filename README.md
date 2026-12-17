# 姚行健（James Yao）的学术主页

[个人主页](https://james-yao-xj.github.io/) 使用 Jekyll 和 [Academic Pages](https://github.com/academicpages/academicpages.github.io)。首页展示姓名、北京大学本科生身份、具身智能导航方向、联系方式和肖像。点击顶部站名可返回首页。

## 修改内容

| 内容 | 源文件 |
| --- | --- |
| 个人资料、公开邮箱、GitHub、访问统计 | `_config.yml` |
| 首页和顶部导航 | `_pages/site/home.md`、`_data/navigation.yml` |
| 教育、研究方向 | `_pages/sections/` 下的 `education.html`、`research.html` |
| 实习与简历中的实习条目 | `_data/internships.yml` |
| 个人项目、教学、荣誉 | `_data/projects.yml`、`_data/teaching.yml`、`_data/honors.yml` |
| 学术动态 | `_pages/sections/news.html` |
| 在线简历和下载版 | `_pages/site/cv.md`、`scripts/export_cv.cjs` |
| 五语文案 | `assets/js/site-translations.js` |

[内容修改指南](docs/EDITING.md) 介绍如何更新各栏目、导出简历和更换照片。[内容依据](docs/academic-profile.md) 记录项目来源及学术经历的分类。

旧论文及附件、学习区、生活照片和博客不进入当前构建。原始资料仍可从公开仓库及历史提交访问。博客模板保留，恢复步骤见[内容修改指南](docs/EDITING.md#恢复博客)。

## 本地预览

在仓库根目录使用 Ruby 和 Bundler。当前依赖使用 Jekyll 3，若 Ruby 4 出现缺少 `csv` 或 `tainted?` 的错误，可切换到兼容的 Ruby 3 环境。

```bash
bundle install
bundle exec jekyll serve -l -H localhost
```

打开 <http://localhost:4000>。修改 `_config.yml` 后重启 Jekyll。请编辑源文件，构建会覆盖 `_site/`。

## 本地回归检查

```bash
bundle exec jekyll build
python3 scripts/check_site.py
git diff --check
```

Python 脚本使用标准库，检查站内路径、重复 ID、锚点、PDF 文件头尾、站点地图、分享摘要、结构化数据及停用资源。它不会请求外站。高数小班课独立部署，更新后需另行打开课程主页和相关 PDF。

布局测试使用 Node.js 20 以上版本与本机 Google Chrome。依赖安装在已忽略的 `local/` 中。

```bash
npm install --prefix local/qa --no-save playwright-core@1.66.0
NODE_PATH="$PWD/local/qa/node_modules" node scripts/check_layout.cjs
```

测试从磁盘加载页面并阻止第三方请求，覆盖五语布局、阿拉伯语方向、键盘与触控导航、无脚本访问、主题切换和打印颜色。外部服务、真实读屏软件和 PDF 视觉效果需单独核验。

### 隔离构建与无障碍回归

在仓库根目录完成 `bundle install`，确认本机已安装 Git、Python 3、Node.js 和 Chrome，再运行以下命令。

```bash
npm install --prefix local/qa --no-save playwright-core@1.66.0 axe-core@4.14.1
python3 scripts/check_clean.py --axe
git diff --check
git diff --cached --check
```

脚本将当前工作区中 Git 跟踪的文件和未被忽略的新增文件复制到临时目录，跳过已删除的文件。它复用本机依赖，执行 `JEKYLL_ENV=production bundle exec jekyll build --safe`，再对新产物运行上述两套检查。临时目录会自动清理，仓库内的 `_site/` 保持原样。尚未加入 Git 的新文件也会进入测试，提交前用 `git status --short` 核对文件清单。

`--axe` 额外检查桌面简体中文和手机阿拉伯语的深浅两种主题。省略此参数即可只运行构建、站内检查和浏览器布局回归。自动扫描不能代替读屏软件实测。

## 界面组件

导航、语言选择与栏目列表使用 [Bootstrap 5.3.3](https://github.com/twbs/bootstrap/tree/v5.3.3/scss) 的 `nav-underline`、`form-select` 和 `list-group-flush`。主题、菜单及关闭图标来自 [Bootstrap Icons 1.11.3](https://github.com/twbs/icons/tree/v1.11.3/icons)。两个项目的 MIT 许可随样式保存在 `assets/vendor/bootstrap/`。站点直接使用本地 CSS 和 SVG，日常构建无需 npm。

更改组件选项时编辑 `scripts/bootstrap.scss`，再从仓库根目录重新生成样式及图标。

```bash
npm install --prefix local/ui --no-save bootstrap@5.3.3 bootstrap-icons@1.11.3 sass@1.77.8
sh scripts/build_ui.sh
```

## 许可与来源

主题基于 Academic Pages 和 Minimal Mistakes，许可见 [LICENSE](LICENSE)。项目的署名见各自页面及原文。
