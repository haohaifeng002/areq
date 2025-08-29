# 业余无线电题库 - 安卓应用打包指南

## 概述

本指南提供了将HTML/CSS/JavaScript题库应用打包成安卓APK的几种方案，推荐使用Apache Cordova方案。

## 📱 方案一：Apache Cordova（推荐）

### 优势
- 原生支持HTML/CSS/JavaScript
- 可访问设备文件系统
- 支持离线运行
- APK体积相对较小
- 配置简单

### 环境要求
1. **Node.js** (建议v16+)
   - 下载：https://nodejs.org/
   
2. **Android Studio** 
   - 下载：https://developer.android.com/studio
   - 需要配置Android SDK

3. **Java JDK** (建议JDK 11)
   - 配置JAVA_HOME环境变量

### 快速开始

#### 1. 使用自动化脚本（推荐）
```bash
# 双击运行 build_android.bat
build_android.bat
```

按照脚本提示操作：
1. 选择"1"安装Cordova
2. 选择"2"创建项目 
3. 选择"3"构建APK
4. 选择"4"在设备上运行

#### 2. 手动操作步骤

**步骤1：安装Cordova**
```bash
npm install -g cordova
```

**步骤2：创建项目**
```bash
cordova create crac-app com.example.cracapp "业余无线电题库"
cd crac-app
```

**步骤3：复制项目文件**
```bash
# 复制HTML/CSS/JS文件到www目录
copy ..\index_mobile.html www\index.html
copy ..\styles.css www\
copy ..\script_mobile.js www\script.js
copy ..\config.xml .

# 创建数据目录并复制CSV文件
mkdir www\data
copy ..\*.csv www\data\

# 复制图片文件（如果有）
mkdir www\images
copy ..\images\*.* www\images\
```

**步骤4：添加安卓平台**
```bash
cordova platform add android
```

**步骤5：安装插件**
```bash
cordova plugin add cordova-plugin-file
cordova plugin add cordova-plugin-whitelist
```

**步骤6：构建APK**
```bash
cordova build android
```

生成的APK位置：
`platforms\android\app\build\outputs\apk\debug\app-debug.apk`

### 配置说明

**config.xml** 主要配置项：
- 应用名称、版本、描述
- 图标和启动画面
- 权限设置
- 平台特定配置

**移动端优化：**
- 使用 `script_mobile.js` 支持Cordova文件系统
- 使用 `index_mobile.html` 优化移动端界面
- 响应式设计适配不同屏幕尺寸

## 📱 方案二：Capacitor

### 优势
- 现代化的Cordova替代方案
- 更好的插件生态系统
- 支持PWA特性

### 步骤
```bash
npm install -g @capacitor/cli
npx cap init "业余无线电题库" "com.example.cracapp"
npx cap add android
npx cap copy
npx cap open android
```

## 📱 方案三：WebView应用

### 适用场景
- 需要更多原生功能
- 希望完全控制应用行为

### 实现方式
创建原生Android项目，使用WebView组件加载HTML文件。

## 📱 方案四：PWA (Progressive Web App)

### 优势
- 无需应用商店分发
- 自动更新
- 跨平台兼容

### 实现
添加`manifest.json`和Service Worker支持。

## 🔧 常见问题

### 1. 构建失败
**问题**：Gradle构建失败
**解决**：
- 检查Android SDK路径配置
- 更新Gradle版本
- 清除构建缓存

### 2. 文件加载失败
**问题**：CSV文件无法加载
**解决**：
- 确保文件已复制到www/data目录
- 检查文件路径大小写
- 使用script_mobile.js文件

### 3. 图片显示问题
**问题**：图片无法显示
**解决**：
- 确保图片文件已复制到www/images目录
- 检查images.csv映射关系
- 验证图片文件格式

### 4. 键盘输入问题
**问题**：软键盘遮挡输入框
**解决**：
- 添加cordova-plugin-keyboard插件
- 配置键盘行为

## 📋 打包清单

构建前确认：
- [ ] Node.js已安装
- [ ] Android Studio已安装并配置SDK
- [ ] JAVA_HOME环境变量已设置
- [ ] Cordova已全局安装
- [ ] 项目文件已准备（HTML/CSS/JS/CSV）
- [ ] config.xml配置正确
- [ ] 插件已安装

## 🚀 发布准备

### 生产版本构建
```bash
cordova build android --release
```

### 签名APK
```bash
# 生成密钥库
keytool -genkey -v -keystore crac-app.keystore -alias crac-app -keyalg RSA -keysize 2048 -validity 10000

# 签名APK
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore crac-app.keystore app-release-unsigned.apk crac-app

# 对齐优化
zipalign -v 4 app-release-unsigned.apk crac-app-release.apk
```

## 📊 性能优化

### 1. 资源优化
- 压缩图片文件
- 最小化CSS/JS文件
- 移除未使用的资源

### 2. 加载优化
- 实现懒加载
- 缓存策略优化
- 预加载关键资源

### 3. 内存优化
- 及时释放DOM引用
- 优化图片显示逻辑
- 限制同时加载的数据量

## 📞 技术支持

如遇问题，请检查：
1. 环境配置是否正确
2. 文件路径是否正确
3. 权限设置是否充分
4. 设备兼容性

建议在模拟器和真机上都进行测试。