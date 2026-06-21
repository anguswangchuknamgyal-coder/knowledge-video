# MiniMax 海螺 API 参考(domestic / minimaxi.com)

> 用于 `scripts/minimax.mjs`。国内域,CNY 计费。**别和国际站 minimax.io 混用。**

## 凭证 / 鉴权
- 控制台:minimaxi.com → 账户管理 → 接口密钥(API Key)与 GroupId。
- 每个请求都要:
  - Header:`Authorization: Bearer <MINIMAX_API_KEY>`
  - URL query:`?GroupId=<MINIMAX_GROUP_ID>`
- 环境变量:`MINIMAX_API_KEY`、`MINIMAX_GROUP_ID`,可选 `MINIMAX_BASE_URL`(默认 `https://api.minimaxi.com/v1`)。
- 所有响应包含 `base_resp.{status_code,status_msg}`,`status_code===0` 才算成功。

## ① 语音合成 T2A V2
- `POST {BASE}/t2a_v2?GroupId=...`,Header 含 `Content-Type: application/json`
- 请求体:
```json
{
  "model": "speech-02-hd",
  "text": "要合成的文本(单次 < 1 万字;>3000 字建议流式)",
  "stream": false,
  "voice_setting": { "voice_id": "<voiceId>", "speed": 1.0, "vol": 1.0, "pitch": 0, "emotion": "happy" },
  "audio_setting": { "sample_rate": 32000, "bitrate": 128000, "format": "mp3", "channel": 1 }
}
```
- 响应:`data.audio` 是 **hex 字符串** → `Buffer.from(hex,'hex')` 写文件。`extra_info` 含音频信息。
- 模型:`speech-2.8-hd/turbo`、`speech-2.6-hd/turbo`、`speech-02-hd/turbo`、`speech-01-hd/turbo`(hd=质量,turbo=快/省;讲解用 hd)。
- 预置声线(克隆前先跑通用):`male-qn-qingse`、`female-shaonv`、`female-yujie`、`audiobook_male_2` 等。

## ② 声音克隆(两步,一次性)
1. 上传样本:`POST {BASE}/files/upload?GroupId=...`,multipart:`purpose=voice_clone`、`file=@音频`。
   - **样本要求:MP3/M4A/WAV,10 秒–5 分钟,< 20MB。**
   - 响应:`file.file_id`。
2. 克隆:`POST {BASE}/voice_clone?GroupId=...`,JSON:`{ "file_id": <file_id>, "voice_id": "<自定义>" }`(可带 `text` 预览;首次合成可能产生小额费用)。
   - 之后合成直接用这个自定义 `voice_id`。

## 待开账号后首跑确认(代码已做成可配/可改)
- `voice_clone` 完整字段与 `voice_id` 命名规则(常见要求:字母开头、≥8 位、含字母数字)。
- GroupId 是否对 `t2a_v2` 仍必带(部分新接口已可仅 Bearer)。
- 精确计费与各接口 QPS/RPM 限频。
- 基址是否仍为 `api.minimaxi.com`(账户控制台为准)。

## 来源
- 同步语音合成 HTTP — platform.minimaxi.com/docs/api-reference/speech-t2a-http
- 接口概览 — platform.minimaxi.com/docs/api-reference/api-overview
- Voice Clone 指南 — platform.minimax.io/docs/guides/speech-voice-clone
- Apidog: How to Clone a Voice Using MiniMax's T2A-01-HD API
- William Chong: Handling Minimax TTS API (hex 解码示例)
