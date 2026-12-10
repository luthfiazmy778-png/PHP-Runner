#include "php-http-sapi.h"

#include <android/log.h>
#include <mutex>
#include <string>

#define TAG "PHP_HTTP_SAPI"
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, TAG, __VA_ARGS__)

static std::mutex sapiMutex;
static std::string documentRoot;
static bool initialized = false;

bool php_http_sapi_initialize(const std::string& root) {
    std::lock_guard<std::mutex> lock(sapiMutex);

    documentRoot = root;

    // The actual PHP SAPI callbacks must be provided
    // by a PHP build configured with a compatible SAPI.
    initialized = false;

    LOGE("PHP HTTP SAPI adapter awaits native PHP SAPI implementation.");
    return false;
}

bool php_http_sapi_execute(const std::string& request) {
    std::lock_guard<std::mutex> lock(sapiMutex);

    if (!initialized) return false;

    return false;
}

void php_http_sapi_shutdown() {
    std::lock_guard<std::mutex> lock(sapiMutex);

    initialized = false;
    documentRoot.clear();
}
