# 汉语声调感知后测系统 · 女生版 / 男生版

> 最终版 · 构建日期 2026-12-12 · **已上线**
> 基于 v2.7（`v2.7-post-2026-11-05`）代码，音频换成新录的 F/M 两套，正式题各自打乱。
> 线上验证日期 2026-12-12：两个链接均 HTTP 200，组别下拉框、48 条音频配置、endpoint 全部正确。

---

## 一、这是什么 / 两个链接

同一套后测系统，做了两个发音人版本，各一个网址：

| 版本 | 目录 | 音频 | 上线后的链接 |
|---|---|---|---|
| 女生版 | `female/` | `Perception_post_audio_F (1-48).mp3` | `https://vivian4849.github.io/Tone-Perception-Post-Test_Female/` |
| 男生版 | `male/` | `Perception_post_audio_M (1-48).mp3` | `https://vivian4849.github.io/Tone-Perception-Post-Test_Male/` |

两个版本**共用同一个 Google Apps Script 后端**（数据仍写进原来那张表，不会分成两张），endpoint 在各自 `assets/config.js` 第 17 行：

```
https://script.google.com/macros/s/AKfycbw79VIcIpIDw8RJdzTRlj57qCgG5LFBSs74IN92QwabRNVZtaoToqnG1xJGWboCFAZU/exec
```

**区分男女版看数据里的哪一列？** 两个版本写进同一张表，用 CSV/表格里的 `audioFile` 字段区分：
- 文件名含 `audio_F` → 女生版
- 文件名含 `audio_M` → 男生版

（原来的 `major` 字段现在存的是组别，不再承担版本区分。）

---

## 二、题目顺序规则（两个链接的关键差异）

### 练习段（8 题）—— 两版完全一致，不 shuffled

| 呈现位置 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| 女生版音频 | F(1) | F(2) | F(3) | F(4) | F(5) | F(6) | F(7) | F(8) |
| 男生版音频 | M(1) | M(2) | M(3) | M(4) | M(5) | M(6) | M(7) | M(8) |

即：前 8 个预测试，男女版用的词和顺序完全一样，只是发音人不同。

### 正式段（40 题）—— 各自打乱，两版不雷同

- 女版按固定顺序呈现：`F(33) → F(37) → F(45) → F(39) → F(30) → …`
- 男版按另一套固定顺序呈现：`M(23) → M(13) → M(30) → M(37) → M(21) → …`
- **逐位置比较，40 个位置上没有一个是同一个词**（重合 0/40），彻底不雷同。
- 两个版本都完整覆盖了原正式题的 1-40，没有漏题、没有重复。

完整逐题对照见 `正式题乱序对照表.tsv`（40 行，含拼音，可直接核对）。

### 答案怎么跟着走的（这一点最重要）

**打乱的只是"呈现顺序"，不是"音频和答案的对应关系"。** 每一题内部仍然是"这个音频 → 它原来的正确答案"。

- 练习：`F/M (1-8)` 沿用原版练习 1-8 的答案
- 正式：`F/M (9-48)` 依次对应原版正式 1-40 的答案

例如原版正式第 25 题 `cān nín` 答案是 `[1,2]`，那么新音频 `F(33)`（女版正式第 1 题）和 `M(30)`（男版正式第 3 题）的答案都是 `[1,2]`——因为它们是同一批录音里的同一个词。

已用脚本逐条比对：**两版共 96 条映射，零差错。**

---

## 三、表单字段改动

`index.html` / `practice.html` / `post.html` 三个页面里，原来的 **Major（专业）自由文本输入框**改成了：

- 标签：`Group 组别`
- 控件：下拉框，三个选项
  - （请选择组别 / Select group）
  - 中意双语版A组 / Chinese-Italian Group A
  - 中意双语版B组 / Chinese-Italian Group B

**内部字段名仍是 `major`**（HTML 的 `name="major"`、URL 参数、CSV 表头、Google 表格列名都没动），所以后端和数据分析脚本完全不用改，下载的数据里组别的列名还是 `major`。

页面其他部分（姓名、国籍、学习时长、HSK、设备、每题最多播放 2 次）都和原版一样。

---

## 四、音频预加载（点击即播、不卡顿）

这套代码本来就带完整预加载，本次原样保留并已确认生效：

1. 页面一打开，脚本就调用 `preloadAudio()`，把当前阶段要用的全部音频（练习 8 个 / 正式 40 个）用 `fetch` 抓成内存里的 blob URL。
2. 4 个并发抓取，每个最多重试 2 次；左下角有 `Loading audio 12 / 40…` 进度提示，全部完成后变绿显示 `Audio ready · 40 files`。
3. 播放时用的是内存里的 blob，不再走网络请求，所以点下去立刻出声。
4. 做当前题时，还会提前预热下一题的音频（`warmAudio`）。
5. 万一某个文件没抓下来，进度条变成红色可点击，点一下单独重试，不会让整场测试卡死。

> 验证时打开任一页面，等左下角出现绿色 `Audio ready · 8 files`（练习页）即可确认预加载完成。

---

## 五、本地验证已做过的检查

| 检查项 | 结果 |
|---|---|
| 两版 config.js / app.js 语法 | 通过 |
| 每版 48 个音频文件是否都存在 | 48/48 存在，0 缺失 |
| 练习段是否为原顺序 1-8 | 两版都正确 |
| 正式段是否覆盖 9-48 无重复 | 两版都正确 |
| 两版正式段逐位置重合数 | 0 / 40（不雷同） |
| 音频→答案映射与原版比对 | 96 条，0 差错 |
| 本地 HTTP 加载 | 首页、config、音频均返回 200 |

---

## 六、GitHub Pages 部署现状（2026-12-12 已完成）

两个版本各推一个仓库，各自开 Pages：

| 版本 | 仓库 | 线上链接 | 状态 |
|---|---|---|---|
| 女生版 | `Tone-Perception-Post-Test_Female` | https://vivian4849.github.io/Tone-Perception-Post-Test_Female/ | 已更新，Pages 原已开启，HTTP 200 |
| 男生版 | `Tone-Perception-Post-Test_Male` | https://vivian4849.github.io/Tone-Perception-Post-Test_Male/ | 本次新建 + 开启 Pages，HTTP 200 |

每个仓库内容是对应目录（`female/` 或 `male/`）的全部文件，放在仓库根目录（不再套一层文件夹）：

```
index.html  practice.html  post.html  apps-script-post.gs
assets/  audio/
```

提交方式：本机 Git 协议被代理阻断，改用 GitHub REST API 逐文件上传（token 只在进程里用，未写进任何文件）。两版各提交 57 个文件，女生版 commit `86081e50`，男生版 commit `a3f41005`。以后手动更新仍可走网页上传或本地 Git。

### 线上已验证（2026-12-12）

| 检查项 | 女生版 | 男生版 |
|---|---|---|
| 首页 HTTP 状态 | 200 | 200 |
| 页面含"中意双语版A组"下拉框 | 是 | 是 |
| 残留旧 Major 输入框 | 无 | 无 |
| config 中音频条目数 | 48 | 48 |
| config 中 endpoint 与约定地址一致 | 是 | 是 |
| 线上音频 `F(1)` / `M(1)` | 200，34794 B | 200，26810 B |

### 建议亲自再验三条（浏览器端，我这边做不了）

1. 打开 `.../exec`，返回 JSON 里应有 `"testBuild":"post"` —— 确认后端是后测那份。
2. 打开站点首页 → 组别下拉能选 → 提交 → 进第 1 题，等左下角变绿 `Audio ready · 8 files` → 点播放立刻有声。
3. 做完一次测试后，到后台表格确认新记录写进去了。

---

## 七、数据在哪 / 以后怎么改

### 后台 endpoint 核实（用户提供的地址）

用户给的 Apps Script 地址：

```
https://script.google.com/macros/s/AKfycbw79VIcIpIDw8RJdzTRlj57qCgG5LFBSs74IN92QwabRNVZtaoToqnG1xJGWboCFAZU/exec
```

核对结果：与 `female/assets/config.js` 和 `male/assets/config.js` 第 12 行的 `window.TONE_TEST_ENDPOINT` **逐字符一致**，也与线上两版 config 一致 → 确认这就是本后测系统的后台提交地址。

- 脚本 `apps-script-post.gs` 里 `const SHEET_ID = ""`，表示数据写进**该脚本所绑定的那张 Google 表格**（不是脚本里写死的某个 ID）。
- 要确认它此刻具体指向哪张表、两个 tab 各有多少行，用浏览器打开只读诊断地址即可（不会写入数据）：
  `https://script.google.com/macros/s/AKfycbw79VIcIpIDw8RJdzTRlj57qCgG5LFBSs74IN92QwabRNVZtaoToqnG1xJGWboCFAZU/exec?diag=1`
  返回里的 `spreadsheetName` / `spreadsheetUrl` 就是表格，`responsesRows` / `submissionsRows` 是行数。
- 本机因网络代理无法访问 `script.google.com`（代理 502、直连超时），此项需在有 Google 访问能力的浏览器里完成。

- Google 表格 `responses`：每个音节一行（28 列）
- Google 表格 `submissions`：每次提交一行（16 列）
- 学生电脑下载的 CSV：`tone-test_post-practice_<姓名>_<时间>.csv` / `tone-test_post_<姓名>_<时间>.csv`
- 分析时按 `question`（题目原始编号）统计；`shownAs` 是学生看到的顺序（本次因在 config 里写死了乱序，两者数值相同）。

**以后要改题：**
- 换音频：保持编号不变，只替换 `audio/` 里的同名文件
- 改答案：改 `assets/config.js` 里那一行 `answer: [t1, t2]`（1-4 = 阴平/阳平/上声/去声）
- 改顺序：直接调整 `config.js` 里条目的先后；改完记得两版都改，保持"正式题不雷同"
- 千万别改音频编号：`F(33)` 永远是正式第 25 题 `cān nín`，改一个数字答案就全错位

**想复现这次的乱序：** 生成时用的是固定随机种子——女版 `20261212`、男版初始 `20261213`（脚本自动避开重合）。生成脚本在本次构建目录 `_build/generate_configs.py`，对照表见 `正式题乱序对照表.tsv`。
