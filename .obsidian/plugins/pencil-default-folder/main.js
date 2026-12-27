/*
 * Pencil Default Folder
 * 让 Pencil 左侧 ribbon 图标（以及命令面板的 Create new whiteboard）
 * 创建的 .pencil 白板文件固定保存到仓库根的 pencil/ 目录：
 *   B:\OverallBase\pencil
 *
 * 原理：Pencil 1.0.6 的 createAndOpenWhiteboard() 通过 this.getActiveFolder()
 * 取「当前活动文件所在文件夹」。本插件在 Pencil 加载后覆盖其实例方法，
 * 使其恒返回 "pencil"，不修改 Pencil 本体文件（插件升级不受影响）。
 */
const { Plugin, Notice } = require("obsidian");

const TARGET_FOLDER = "pencil";
const PENCIL_PLUGIN_ID = "pencil";

module.exports = class PencilDefaultFolderPlugin extends Plugin {
  async onload() {
    this.applied = false;
    this.retryTimers = [];

    const tryApply = () => this.applyPatch();
    this.app.workspace.onLayoutReady(tryApply);

    // 兜底：若加载顺序导致 Pencil 实例尚未就绪，延迟重试几次
    [300, 1000, 3000].forEach((ms) => {
      this.retryTimers.push(setTimeout(tryApply, ms));
    });
  }

  onunload() {
    for (const timer of this.retryTimers) clearTimeout(timer);
    this.retryTimers = [];

    const pencil = this.app.plugins && this.app.plugins.plugins[PENCIL_PLUGIN_ID];
    if (pencil && this.patchedFn && pencil.getActiveFolder === this.patchedFn) {
      // 删除实例自有属性，自动恢复 Pencil 原型上的原始方法
      delete pencil.getActiveFolder;
    }
  }

  async applyPatch() {
    if (this.applied) return;

    const plugins = this.app.plugins && this.app.plugins.plugins;
    const pencil = plugins && plugins[PENCIL_PLUGIN_ID];
    if (!pencil || typeof pencil.createAndOpenWhiteboard !== "function") return;

    // 确保目标文件夹存在
    if (!this.app.vault.getAbstractFileByPath(TARGET_FOLDER)) {
      try {
        await this.app.vault.createFolder(TARGET_FOLDER);
      } catch (err) {
        console.error("pencil-default-folder: 创建目录失败", err);
        new Notice(`Pencil 默认目录创建失败：${TARGET_FOLDER}/`);
        return;
      }
    }

    if (typeof pencil.getActiveFolder !== "function") {
      console.warn("pencil-default-folder: 未找到 Pencil 的 getActiveFolder 方法，可能版本已变更");
      new Notice("Pencil 默认目录补丁未生效：插件版本不兼容");
      for (const timer of this.retryTimers) clearTimeout(timer);
      this.retryTimers = [];
      return;
    }

    this.patchedFn = () => TARGET_FOLDER;
    pencil.getActiveFolder = this.patchedFn;
    this.applied = true;

    for (const timer of this.retryTimers) clearTimeout(timer);
    this.retryTimers = [];
    console.log(`pencil-default-folder: 新白板将固定保存到 ${TARGET_FOLDER}/`);
    new Notice(`Pencil 白板默认保存到 ${TARGET_FOLDER}/`);
  }
};
