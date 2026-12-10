package com.phprunner

object NativePHP {

    init {
        System.loadLibrary("php_runner")
    }

    external fun getRuntimeStatus(): String
}
