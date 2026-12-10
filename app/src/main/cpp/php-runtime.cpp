#include "php-runtime.h"
#include "http-server.h"

#include <php_embed.h>
#include <android/log.h>
#include <mutex>
#include <string>

#define TAG "PHP_RUNNER"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, TAG, __VA_ARGS__)

static std::mutex phpMutex;
static bool phpInitialized = false;

bool php_runtime_start(const std::string& projectPath) {
    std::lock_guard<std::mutex> lock(phpMutex);

    if (phpInitialized) {
        return true;
    }

    std::string script = projectPath + "/index.php";

    char arg0[] = "php-runner";
    char arg1[] = "-q";
    char* argv[] = {arg0, arg1, nullptr};

    if (php_embed_init(2, argv) != SUCCESS) {
        LOGE("PHP initialization failed");
        return false;
    }

    phpInitialized = true;

    zend_file_handle fileHandle;
    zend_stream_init_filename(&fileHandle, script.c_str());

    if (php_execute_script(&fileHandle) != SUCCESS) {
        LOGE("PHP script execution failed: %s", script.c_str());
        php_embed_shutdown();
        phpInitialized = false;
        return false;
    }

    LOGI("PHP script executed: %s", script.c_str());
    return true;
}

void php_runtime_stop() {
    http_server_stop();
    std::lock_guard<std::mutex> lock(phpMutex);

    if (phpInitialized) {
        php_embed_shutdown();
        phpInitialized = false;
        LOGI("PHP engine stopped");
    }
}
