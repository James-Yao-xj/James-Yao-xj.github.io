# 内容修改指南

从仓库根目录按下列路径找文件。修改已有页面时保留原来的 `permalink`，以免旧链接失效。

## 实习与荣誉

- 实习页和简历共用 `_data/internships.yml`。保持 `id` 稳定，更新中英文机构名称、起止时间和对应五语译文，重新导出简历。
- 荣誉页与在线简历共用 `_data/honors.yml`。按年份倒序填写中英文名称和奖项等级，保留已有条目 ID。同步更新翻译、摘要和公开简历 PDF。

## 更新学术动态

在 `_pages/sections/news.html` 的 `entries` 中按月份倒序维护学术节点，保留稳定的 `id`。每条填写 `month`（如 `"2026-11"`）、`label` 和 `title`，有公开链接时填写 `url`，同步补充译文。投稿和录用分开记录。奖项只在荣誉页和简历中展示。

## 教育与研究

在 `_pages/sections/` 下编辑 `education.html` 和 `research.html`。每条经历使用稳定的 `id`、`title` 和 `detail`。需要跳转时同时填写 `link` 和 `url`。研究方向为具身智能导航，课程背景单列，其他软件与摄影工作归入个人项目。核对[内容依据](academic-profile.md)后再更新简历和动态。

## 项目与教学

- **项目** 在 `_data/projects.yml` 中填写稳定的 `id`、`name` 和 `description`。介绍项目用途、实现方式和已确认的个人贡献。有公开仓库时填写 `repository`，配套工具用 `repository_label` 标明范围。
- **教学** 在 `_data/teaching.yml` 填写教学职务 `title` 和讲义目录地址 `url`。讲义及习题在独立课程站维护。

## 更新公开简历

编辑 `_pages/site/cv.md` 与五语词表。教育、项目和技能需人工同步，奖项读取 `_data/honors.yml`。下载版独立于 MyCV。公开简历仅使用公开邮箱和 GitHub，导出前核对手机号、学号等隐私信息。

按 [README](../README.md#本地回归检查) 安装浏览器测试依赖后，在仓库根目录运行以下命令。导出会覆盖 `files/cv-zh.pdf` 和 `files/cv-en.pdf`，第二次构建才会复制新 PDF。

```bash
bundle exec jekyll build
NODE_PATH="$PWD/local/qa/node_modules" node scripts/export_cv.cjs
bundle exec jekyll build
python3 scripts/check_site.py
```

打开两份 PDF，检查各自是否为单页 A4、文字完整、项目跳转与邮箱正确。

## 首页照片和界面

首页照片在 `_pages/site/home.md`，侧栏头像在 `_includes/author-profile.html`。更换 `images/Profile.png` 时同步更新 `images/portrait.webp` 和 `images/Profile-192.webp`。首页图片的宽高属性应与原图一致。检查手机裁切、桌面比例和头像替代文字。分享图由 `_config.yml` 的 `og_image` 指定。

顶部菜单由 `_data/navigation.yml` 控制，站名链接首页。英文和法文可分别用 `short_en`、`short_fr` 缩短导航标签。界面样式在 `assets/css/interface.css`，简历另用 `assets/css/cv-layout.scss` 和 `tokens.css`。导航、主题和打印交互在 `assets/js/site-ui.js`。

## 五语文字与搜索摘要

`assets/js/site-translations.js` 每行依次为简体中文、英文、繁体中文、法文、阿拉伯文。中英文原句用作匹配键，修改正文时同步更新。需保留原文的片段可加 `data-original-language`。预览时使用 `?lang=zh-Hans`、`?lang=en`、`?lang=zh-Hant`、`?lang=fr` 和 `?lang=ar`，检查标题、导航及阿拉伯语右起排版。

分享摘要依次取页面的 `description`、`summary`、`excerpt` 和站点描述。分享卡片使用构建时的语言。页面身份信息在 `_includes/structured-data.html` 中生成。暂不收录的页面同时设 `noindex: true` 和 `sitemap: false`。

## 访问统计

`_config.yml` 的 `visitor_stats.goatcounter_url` 控制 GoatCounter 统计。页脚接近可见区域才请求总数，同一标签页缓存一分钟。请求失败时隐藏总数。清空该配置可关闭两项请求。

## 恢复博客

当前构建排除博客。仅新增文章不会使它上线。若以后决定恢复，先在本地副本验证。

1. 从 `_config.yml` 的 `exclude` 中移除 `_posts` 和 `_pages/archives` 两项。保留旧学习区、生活动态及其附件的排除规则。
2. 在 `_posts/` 创建 `YYYY-MM-DD-short-name.md`，在文件头填写 `title`、`date`、`excerpt`，按需填写 `categories` 与 `tags`。先核对日期，当前配置允许未来日期文章参与构建。
3. 在 `_data/navigation.yml` 添加指向 `/year-archive/` 的入口，补充导航和归档的五语文案。检查年份、分类、标签、旧地址跳转与文章返回链接。
4. 当前 `scripts/check_site.py` 会拦截归档路径。恢复时仅调整 `RETIRED` 中博客相关规则，保留学习区和生活内容检查。按 [README](../README.md#本地回归检查) 复测。订阅源需另行配置。
5. 留言默认关闭。如需启用，先核对 giscus 授权及 Discussions 分类，再设置 `reader_comments.enabled`。只有博客正文会加载 `_includes/site-comments.js`。

旧笔记导出方法见[归档记录](COURSE_NOTES.md)。构建排除不会移除公开仓库中的源文件和历史记录。
