# 猫头鹰来信 · Owl Post
单人网页魔法冒险与 Android 测试版。进入学校前可以先点「角色图鉴」转动模型。进入游戏后，「旅行」切换区域，「活点地图」选择校内地标，右侧「AI」可打开对话、行动和接口设置。按住左侧摇杆移动，右侧滑动转向。手机建议先用省电模式。

## 运行
使用 Node.js 22 以上版本，在项目根目录运行 `node tools/build.mjs`，用浏览器打开 dist/index.html。将 dist 完整部署在 HTTPS 站点后可安装 PWA。前端与 Android 都使用相同的内嵌引擎。

## Android
Android 原生轻量 WebView 壳内置离线网页，网络权用于可选的自定义 AI 服务。Android 8 或以上系统，建议更新系统 WebView。构建脚本在 Linux 上使用 JDK 21、Android SDK Platform 35 和 Build Tools 35.0.0。仅用测试签名，私人密钥不进入仓库。安装不同签名的同包名构建会冲突，请留意卸载会清空存档。

## 进度和数据
游戏中的选项与任务可以离线使用。AI 由玩家选择是否连接，使用支持跨域的 HTTPS 兼容接口。玩家自己的临时授权仅在页面会话内使用，不向任何人提供密钥或把它们写入代码。建议通过自己的服务端网关转发请求并限制用量。世界线进度保存在各设备本机，不跨设备同步。

## 下载与重建
在 GitHub Actions 找到最近一次通过的 Owl Post Android，下载 OwlPost-Android，解压得到 OwlPost.apk。每次云构建使用独立测试签名，固定签名需另行配置。也可以在安装了 Android SDK 的 Linux 电脑上设置 ANDROID_HOME，运行以下命令。

```sh
node tools/build.mjs
bash android-shell/build.sh
```

如需 Capacitor，使用根目录的 capacitor.config.json 和 Node 22、JDK 21、Android Studio。运行以下命令首次生成工程，以后只需重新构建网页再同步。调试包在 android/app/build/outputs/apk/debug/ 下。

```sh
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

## AI 接口
填写兼容 Chat Completions 的 HTTPS 根地址（例如以 /v1 结尾）、模型和可选临时令牌。也可填写以 /chat/completions 结尾的完整 URL。测试并连接后，与 NPC 交互会触发推理。可以手动让对方行动，或在附近打开自动行动。自动回合每次启用最多五次，失败后暂停。聊天与令牌仅在页面内存中保存，刷新会清空。接口需允许来自实际网页地址或 APK 的 https://appassets.androidplatform.net 的跨域 POST 和 OPTIONS，包括 Authorization、Content-Type 请求头。不要在项目中写入私钥。

可选 server/gateway.mjs 在自己的 HTTPS 反向代理后运行，服务商密钥放入进程环境变量。设置 ALLOW_ORIGINS（英文逗号分隔）、UPSTREAM_URL（完整 HTTPS 地址）、UPSTREAM_KEY、MODEL 和随机的 CLIENT_TOKEN 后运行 node server/gateway.mjs。仅代理 /v1/chat/completions，并在反向代理处配置 TLS、限额和日志脱敏。游戏内填写同一模型、代理地址和 CLIENT_TOKEN。只供私人小范围使用，勿向不受信任的访客公开临时令牌。
