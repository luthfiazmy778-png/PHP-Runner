"use strict";

const App = {
    state: {
        project: null,
        rootId: "",
        currentId: "",
        folderStack: [],
        files: [],
        filteredFiles: [],
        page: "homePage",
        serverRunning: false
    },

    init() {
        this.cache();
        this.bindEvents();
        this.loadSavedProject();
        this.renderServer();
        this.log("PHP Runner initialized.");
    },

    cache() {
        const ids = [
            "projectName", "projectPath", "managerProjectName",
            "managerProjectPath", "fileCount", "folderCount",
            "projectSize", "fileList", "fileSearch", "fileSort",
            "breadcrumbs", "fileFooter", "projectDetection",
            "activityLog", "serverStatus", "startServer", "stopServer"
        ];

        ids.forEach(id => {
            this[id] = document.getElementById(id);
        });
    },

    bindEvents() {
        document.querySelectorAll("[data-page]").forEach(button => {
            button.addEventListener("click", () => {
                this.navigate(button.dataset.page);
            });
        });

        document.getElementById("selectProject")
            .addEventListener("click", () => this.selectProject());

        document.getElementById("homeSelectProject")
            .addEventListener("click", () => this.selectProject());

        document.getElementById("changeProject")
            .addEventListener("click", () => this.selectProject());

        document.getElementById("emptySelectProject")
            .addEventListener("click", () => this.selectProject());

        document.getElementById("refreshFiles")
            .addEventListener("click", () => this.loadDirectory());

        document.getElementById("fileSearch")
            .addEventListener("input", () => this.filterFiles());

        document.getElementById("fileSort")
            .addEventListener("change", () => this.filterFiles());

        document.getElementById("clearSearch")
            .addEventListener("click", () => {
                this.fileSearch.value = "";
                this.filterFiles();
            });

        document.getElementById("fileList")
            .addEventListener("click", event => {
                const row = event.target.closest("[data-file-index]");
                if (!row) return;

                const file = this.state.filteredFiles[
                    Number(row.dataset.fileIndex)
                ];

                if (!file) return;

                if (file.directory) {
                    this.openDirectory(file);
                } else {
                    this.log("Selected file: " + file.name);
                }
            });

        document.getElementById("breadcrumbs")
            .addEventListener("click", event => {
                const crumb = event.target.closest("[data-crumb-index]");
                if (!crumb) return;
                this.navigateBreadcrumb(Number(crumb.dataset.crumbIndex));
            });

        document.getElementById("startServer")
            .addEventListener("click", () => this.startServer());

        document.getElementById("stopServer")
            .addEventListener("click", () => this.stopServer());

        document.getElementById("copyAddress")
            .addEventListener("click", () => this.copyAddress());

        document.getElementById("clearLogs")
            .addEventListener("click", () => {
                this.activityLog.replaceChildren();
                this.log("Activity log cleared.");
            });

        document.getElementById("removeProject")
            .addEventListener("click", () => this.disconnectProject());

        document.getElementById("settingsButton")
            .addEventListener("click", () => this.navigate("settingsPage"));
    },

    navigate(pageId) {
        const page = document.getElementById(pageId);
        if (!page) return;

        document.querySelectorAll(".page").forEach(item => {
            item.classList.remove("active");
        });

        page.classList.add("active");

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.page === pageId
            );
        });

        this.state.page = pageId;

        if (pageId === "projectsPage" && this.state.project) {
            this.loadDirectory();
        }
    },

    loadSavedProject() {
        try {
            if (!window.PHPRunner) return;

            const saved = JSON.parse(
                window.PHPRunner.getSavedProject()
            );

            if (saved.uri && saved.rootId) {
                this.setProject(
                    saved.name,
                    saved.uri,
                    saved.rootId,
                    false
                );
            }
        } catch (error) {
            this.log("Unable to restore saved project.");
        }
    },

    selectProject() {
        if (!window.PHPRunner) {
            this.showProjectError("Android folder access is unavailable.");
            return;
        }

        try {
            window.PHPRunner.openProjectPicker();
        } catch (error) {
            this.showProjectError("Unable to open folder picker.");
        }
    },

    onProjectSelected(name, uri, rootId) {
        this.setProject(name, uri, rootId, true);
    },

    setProject(name, uri, rootId, announce = true) {
        this.state.project = {
            name: name || "PHP Project",
            uri: uri || ""
        };

        this.state.rootId = rootId || "";
        this.state.currentId = this.state.rootId;
        this.state.folderStack = [{
            id: this.state.rootId,
            name: this.state.project.name
        }];

        this.renderProject();

        if (announce) {
            this.log("Project connected: " + this.state.project.name);
            this.navigate("projectsPage");
        }

        this.loadDirectory();
    },

    renderProject() {
        const project = this.state.project;
        const name = project ? project.name : "No project selected";
        const path = project ? "Android storage · Selected folder" :
            "Choose a project folder to get started.";

        this.projectName.textContent = name;
        this.projectPath.textContent = path;
        this.managerProjectName.textContent = name;
        this.managerProjectPath.textContent = project
            ? "Storage Access Framework · " + name
            : "Select a folder from device storage.";

        if (!project) {
            this.fileCount.textContent = "0";
            this.folderCount.textContent = "0";
            this.projectSize.textContent = "—";
        }
    },

    async loadDirectory() {
        if (!this.state.project || !this.state.currentId) {
            this.renderEmpty("Select a project folder to view its files.");
            return;
        }

        this.fileList.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-spinner fa-spin"></i>
                <strong>Loading project files</strong>
                <p>Reading folder contents from device storage.</p>
            </div>`;

        try {
            if (!window.PHPRunner) {
                throw new Error("Android storage bridge unavailable.");
            }

            const result = JSON.parse(
                window.PHPRunner.listProjectFiles(this.state.currentId)
            );

            if (result.error) throw new Error(result.error);

            this.state.files = Array.isArray(result.items)
                ? result.items
                : [];

            this.updateBreadcrumbs();
            this.filterFiles();
            this.updateProjectAnalysis();
            this.log("Folder loaded: " + this.state.files.length + " items.");
        } catch (error) {
            this.renderEmpty(error.message || "Unable to read this folder.");
            this.fileFooter.textContent = "Folder could not be loaded";
            this.log("Folder error: " + (error.message || "Unknown error"));
        }
    },

    openDirectory(folder) {
        this.state.currentId = folder.id;

        this.state.folderStack.push({
            id: folder.id,
            name: folder.name
        });

        this.fileSearch.value = "";
        this.loadDirectory();
    },

    navigateBreadcrumb(index) {
        const target = this.state.folderStack[index];
        if (!target) return;

        this.state.folderStack = this.state.folderStack.slice(0, index + 1);
        this.state.currentId = target.id;
        this.fileSearch.value = "";
        this.loadDirectory();
    },

    updateBreadcrumbs() {
        this.breadcrumbs.replaceChildren();

        this.state.folderStack.forEach((folder, index) => {
            if (index > 0) {
                const separator = document.createElement("i");
                separator.className = "fa-solid fa-chevron-right crumb-separator";
                this.breadcrumbs.appendChild(separator);
            }

            const button = document.createElement("button");
            button.className = "crumb";
            button.textContent = folder.name;
            button.dataset.crumbIndex = String(index);

            if (index === this.state.folderStack.length - 1) {
                button.classList.add("muted");
            }

            this.breadcrumbs.appendChild(button);
        });
    },

    filterFiles() {
        const query = this.fileSearch.value.trim().toLowerCase();
        const sort = this.fileSort.value;

        let files = this.state.files.filter(file =>
            file.name.toLowerCase().includes(query)
        );

        files.sort((a, b) => {
            if (a.directory !== b.directory) {
                return a.directory ? -1 : 1;
            }

            if (sort === "size") {
                return (b.size || 0) - (a.size || 0);
            }

            if (sort === "modified") {
                return (b.modified || 0) - (a.modified || 0);
            }

            if (sort === "type") {
                return this.getExtension(a.name)
                    .localeCompare(this.getExtension(b.name)) ||
                    a.name.localeCompare(b.name);
            }

            return a.name.localeCompare(b.name);
        });

        this.state.filteredFiles = files;
        this.renderFiles(files);
    },

    renderFiles(files) {
        this.fileList.replaceChildren();

        if (!files.length) {
            this.renderEmpty(
                this.state.files.length
                    ? "No files match your search."
                    : "This folder is empty."
            );
            this.updateStats();
            this.fileFooter.textContent = "0 items in this folder";
            return;
        }

        files.forEach((file, index) => {
            const row = document.createElement("button");
            row.className = "file-row";
            row.dataset.fileIndex = String(index);
            row.type = "button";

            const nameCell = document.createElement("span");
            nameCell.className = "file-name-cell";

            const icon = document.createElement("span");
            icon.className = "file-type-icon";

            const iconClass = this.getFileIcon(file);
            icon.classList.add(iconClass.style);
            icon.innerHTML = `<i class="${iconClass.icon}"></i>`;

            const text = document.createElement("span");
            text.className = "file-name-text";

            const title = document.createElement("strong");
            title.textContent = file.name;

            const subtitle = document.createElement("small");
            subtitle.textContent = file.directory
                ? "Folder"
                : this.getExtension(file.name).toUpperCase() || "File";

            text.append(title, subtitle);
            nameCell.append(icon, text);

            const size = document.createElement("span");
            size.className = "file-size";
            size.textContent = file.directory
                ? "—"
                : this.formatSize(file.size);

            const type = document.createElement("span");
            type.className = "file-type-label";
            type.textContent = file.directory
                ? "Folder"
                : this.getExtension(file.name) || "File";

            row.append(nameCell, size, type);
            this.fileList.appendChild(row);
        });

        this.updateStats();

        this.fileFooter.textContent =
            files.length + " visible item" + (files.length === 1 ? "" : "s");
    },

    getFileIcon(file) {
        if (file.directory) {
            return { icon: "fa-solid fa-folder", style: "folder" };
        }

        const ext = this.getExtension(file.name);

        if (ext === "php" || ext === "phtml") {
            return { icon: "fa-brands fa-php", style: "php" };
        }

        const icons = {
            html: "fa-brands fa-html5",
            htm: "fa-brands fa-html5",
            css: "fa-brands fa-css3-alt",
            js: "fa-brands fa-js",
            json: "fa-solid fa-brackets-curly",
            xml: "fa-solid fa-code",
            md: "fa-brands fa-markdown",
            sql: "fa-solid fa-database",
            txt: "fa-solid fa-file-lines",
            zip: "fa-solid fa-file-zipper",
            png: "fa-solid fa-file-image",
            jpg: "fa-solid fa-file-image",
            jpeg: "fa-solid fa-file-image",
            svg: "fa-solid fa-file-image"
        };

        return {
            icon: icons[ext] || "fa-solid fa-file",
            style: ["html", "htm", "css", "js", "json", "xml"].includes(ext)
                ? "code"
                : ""
        };
    },

    updateStats() {
        const files = this.state.files;
        const regularFiles = files.filter(file => !file.directory);
        const folders = files.filter(file => file.directory);
        const size = regularFiles.reduce(
            (total, file) => total + (Number(file.size) || 0),
            0
        );

        this.fileCount.textContent = String(regularFiles.length);
        this.folderCount.textContent = String(folders.length);
        this.projectSize.textContent = this.formatSize(size);
    },

    updateProjectAnalysis() {
        const names = this.state.files.map(file => file.name.toLowerCase());
        const checks = [
            ["index.php", "PHP entry point"],
            ["composer.json", "Composer"],
            ["vendor", "Dependencies"],
            [".htaccess", "Apache config"],
            ["artisan", "Laravel"],
            ["public", "Public directory"],
            ["wp-config.php", "WordPress"]
        ];

        const found = checks.filter(([name]) => names.includes(name));
        const detection = this.projectDetection;
        detection.replaceChildren();

        const icon = document.createElement("div");
        icon.className = "detection-icon";
        icon.innerHTML = '<i class="fa-solid fa-code"></i>';

        const content = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = "Project analysis";

        const description = document.createElement("p");
        description.textContent = found.length
            ? "Recognized project components in the current folder."
            : "No common PHP project markers found in this folder.";

        content.append(heading, description);

        if (found.length) {
            const tags = document.createElement("div");
            tags.className = "detection-tags";

            found.forEach(([, label]) => {
                const tag = document.createElement("span");
                tag.className = "detection-tag";
                tag.textContent = label;
                tags.appendChild(tag);
            });

            content.appendChild(tags);
        }

        detection.append(icon, content);
    },

    renderEmpty(message) {
        this.fileList.replaceChildren();

        const empty = document.createElement("div");
        empty.className = "empty-state";

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-folder-open";

        const title = document.createElement("strong");
        title.textContent = "Nothing to display";

        const description = document.createElement("p");
        description.textContent = message;

        empty.append(icon, title, description);

        if (!this.state.project) {
            const button = document.createElement("button");
            button.className = "primary-button";
            button.innerHTML = '<i class="fa-solid fa-folder-plus"></i> Select Project';
            button.addEventListener("click", () => this.selectProject());
            empty.appendChild(button);
        }

        this.fileList.appendChild(empty);
    },

    formatSize(bytes) {
        const value = Number(bytes) || 0;
        if (value < 1024) return value + " B";
        if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KB";
        if (value < 1024 * 1024 * 1024) {
            return (value / (1024 * 1024)).toFixed(1) + " MB";
        }
        return (value / (1024 * 1024 * 1024)).toFixed(2) + " GB";
    },

    getExtension(name) {
        const index = name.lastIndexOf(".");
        return index > 0 ? name.slice(index + 1).toLowerCase() : "";
    },

    showProjectError(message) {
        this.log(message);
        this.renderEmpty(message);
    },

    disconnectProject() {
        if (!this.state.project) {
            this.log("No project is connected.");
            return;
        }

        try {
            window.PHPRunner.clearSavedProject();
        } catch (_) {}

        this.state.project = null;
        this.state.rootId = "";
        this.state.currentId = "";
        this.state.folderStack = [];
        this.state.files = [];
        this.state.filteredFiles = [];

        this.renderProject();
        this.renderEmpty("Select a project folder to view its files.");
        this.breadcrumbs.innerHTML = '<span class="crumb muted">No project</span>';
        this.projectDetection.innerHTML = `
            <div class="detection-icon"><i class="fa-solid fa-code"></i></div>
            <div><strong>Project analysis</strong>
            <p>Select a project folder to analyze its structure.</p></div>`;
        this.fileFooter.textContent = "No folder opened";
        this.log("Project disconnected.");
        this.navigate("projectsPage");
    },

    renderServer() {
        this.serverStatus.innerHTML =
            '<span class="status-dot"></span> Stopped';
        this.startServer.disabled = false;
        this.stopServer.disabled = true;
    },

    startServer() {
        this.log("Cannot start server: embedded PHP runtime is not installed.");
        document.getElementById("runtimeNotice").textContent =
            "PHP runtime is not installed. Server startup is unavailable.";
    },

    stopServer() {
        this.log("No server is currently running.");
    },

    async copyAddress() {
        const address = "http://127.0.0.1:8000";

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(address);
                this.log("Local address copied.");
            } else {
                this.log("Clipboard is unavailable in this environment.");
            }
        } catch (_) {
            this.log("Unable to copy local address.");
        }
    },

    log(message) {
        if (!this.activityLog) return;

        const entry = document.createElement("div");
        entry.className = "log-entry";

        const time = document.createElement("span");
        time.className = "log-time";
        time.textContent = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

      entry.append(time, document.createTextNode(" " + message));
        this.activityLog.appendChild(entry);

        while (this.activityLog.children.length > 100) {
            this.activityLog.removeChild(this.activityLog.firstChild);
        }

        this.activityLog.scrollTop = this.activityLog.scrollHeight;
    }
};

window.App = App;

document.addEventListener("DOMContentLoaded", () => {
    App.init();
});
