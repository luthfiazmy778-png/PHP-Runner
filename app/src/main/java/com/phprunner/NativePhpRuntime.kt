package com.phprunner

object NativePhpRuntime {

    private var loaded = false

    fun isAvailable(): Boolean {
        if (loaded) return true

        return try {
            System.loadLibrary("phpruntime")
            loaded = true
            true
        } catch (error: UnsatisfiedLinkError) {
            false
        }
    }

    external fun start(projectPath: String, port: Int): Boolean

    external fun stop()
}
