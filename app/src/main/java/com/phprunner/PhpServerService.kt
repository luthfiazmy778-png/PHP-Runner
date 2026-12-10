package com.phprunner

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder

class PhpServerService : Service() {

    companion object {
        const val ACTION_START = "com.phprunner.START_SERVER"
        const val ACTION_STOP = "com.phprunner.STOP_SERVER"

        const val EXTRA_PROJECT = "project_path"
        const val EXTRA_PORT = "server_port"

        private const val CHANNEL_ID = "php_runner_server"
        private const val NOTIFICATION_ID = 1001
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(
        intent: Intent?,
        flags: Int,
        startId: Int
    ): Int {

        when (intent?.action) {
            ACTION_START -> {
                val project = intent.getStringExtra(EXTRA_PROJECT) ?: ""
                val port = intent.getIntExtra(EXTRA_PORT, 8000)

                startForeground(
                    NOTIFICATION_ID,
                    createNotification("Menyiapkan PHP Runtime...")
                )

                if (!NativePhpRuntime.isAvailable()) {
                    stopForeground(STOP_FOREGROUND_REMOVE)
                    stopSelf()
                    sendStatus("runtime_missing")
                    return START_NOT_STICKY
                }

                Thread {
                    try {
                        val started = NativePhpRuntime.start(project, port)

                        if (started) {
                            sendStatus("running")
                        } else {
                            sendStatus("runtime_error")
                            stopForeground(STOP_FOREGROUND_REMOVE)
                            stopSelf()
                        }
                    } catch (error: Exception) {
                        sendStatus("error:${error.message}")
                        stopSelf()
                    }
                }.start()
            }

            ACTION_STOP -> {
                NativePhpRuntime.stop()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                sendStatus("stopped")
            }
        }

        return START_NOT_STICKY
    }

    private fun sendStatus(status: String) {
        sendBroadcast(
            Intent("com.phprunner.SERVER_STATUS").apply {
                setPackage(packageName)
                putExtra("status", status)
            }
        )
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "PHP Runner Server",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java)
                .createNotificationChannel(channel)
        }
    }

    private fun createNotification(message: String): Notification {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("PHP Runner")
                .setContentText(message)
                .setSmallIcon(android.R.drawable.stat_notify_sync)
                .setOngoing(true)
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setContentTitle("PHP Runner")
                .setContentText(message)
                .setSmallIcon(android.R.drawable.stat_notify_sync)
                .setOngoing(true)
                .build()
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        NativePhpRuntime.stop()
        super.onDestroy()
    }
}
