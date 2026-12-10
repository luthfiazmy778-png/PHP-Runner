#include <jni.h>
#include <string>
#include <android/log.h>

#define TAG "PHPRunnerNative"

extern "C"
JNIEXPORT jstring JNICALL
Java_com_phprunner_NativePHP_getRuntimeStatus(
    JNIEnv* env,
    jobject
) {
    return env->NewStringUTF(
        "PHP Native Bridge siap. Runtime PHP belum ditautkan."
    );
}
