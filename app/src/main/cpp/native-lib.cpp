#include <jni.h>
#include <android/log.h>
#include <string>

#include "php-runtime.h"

#define TAG "PHP_RUNNER"
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, TAG, __VA_ARGS__)

extern "C"
JNIEXPORT jboolean JNICALL
Java_com_phprunner_NativePhpRuntime_start(
    JNIEnv* env,
    jobject,
    jstring projectPath,
    jint port
) {
    if (!projectPath) return JNI_FALSE;

    const char* path = env->GetStringUTFChars(projectPath, nullptr);
    if (!path) return JNI_FALSE;

    std::string project(path);
    env->ReleaseStringUTFChars(projectPath, path);

    if (port < 1024 || port > 65535) {
        LOGE("Invalid server port");
        return JNI_FALSE;
    }

    return php_runtime_start(project) ? JNI_TRUE : JNI_FALSE;
}

extern "C"
JNIEXPORT void JNICALL
Java_com_phprunner_NativePhpRuntime_stop(
    JNIEnv*,
    jobject
) {
    php_runtime_stop();
}
