package com.phprunner

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.provider.DocumentsContract
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : Activity() {
    private lateinit var webView: WebView

    companion object {
        private const val PICK_FOLDER_REQUEST = 1001
        private const val PREFS_NAME = "php_runner_settings"
        private const val PROJECT_URI_KEY = "project_uri"
        private const val PROJECT_NAME_KEY = "project_name"
        private const val PROJECT_ROOT_KEY = "project_root_id"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = true
        }

        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()
        webView.addJavascriptInterface(AndroidBridge(), "PHPRunner")
        setContentView(webView)
        webView.loadUrl("file:///android_asset/index.html")
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun openProjectPicker() {
            runOnUiThread {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                    addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                        Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                    )
                }
                startActivityForResult(intent, PICK_FOLDER_REQUEST)
            }
        }

        @JavascriptInterface
        fun getSavedProject(): String {
            val prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            return JSONObject().apply {
                put("name", prefs.getString(PROJECT_NAME_KEY, "") ?: "")
                put("uri", prefs.getString(PROJECT_URI_KEY, "") ?: "")
                put("rootId", prefs.getString(PROJECT_ROOT_KEY, "") ?: "")
            }.toString()
        }

        @JavascriptInterface
        fun listProjectFiles(documentId: String): String {
            val prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            val treeUriText = prefs.getString(PROJECT_URI_KEY, "") ?: ""
            val rootId = prefs.getString(PROJECT_ROOT_KEY, "") ?: ""

            if (treeUriText.isBlank() || rootId.isBlank()) {
                return JSONObject().put("error", "No project folder selected").toString()
            }

            return try {
                val treeUri = Uri.parse(treeUriText)
                val currentId = documentId.ifBlank { rootId }
                val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(
                    treeUri,
                    currentId
                )

                val items = JSONArray()
                val projection = arrayOf(
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    DocumentsContract.Document.COLUMN_MIME_TYPE,
                    DocumentsContract.Document.COLUMN_SIZE,
                    DocumentsContract.Document.COLUMN_LAST_MODIFIED
                )

                contentResolver.query(
                    childrenUri,
                    projection,
                    null,
                    null,
                    "${DocumentsContract.Document.COLUMN_DISPLAY_NAME} COLLATE NOCASE ASC"
                )?.use { cursor ->
                    val idIndex = cursor.getColumnIndex(
                        DocumentsContract.Document.COLUMN_DOCUMENT_ID
                    )
                    val nameIndex = cursor.getColumnIndex(
                        DocumentsContract.Document.COLUMN_DISPLAY_NAME
                    )
                    val mimeIndex = cursor.getColumnIndex(
                        DocumentsContract.Document.COLUMN_MIME_TYPE
                    )
                    val sizeIndex = cursor.getColumnIndex(
                        DocumentsContract.Document.COLUMN_SIZE
                    )
                    val modifiedIndex = cursor.getColumnIndex(
                        DocumentsContract.Document.COLUMN_LAST_MODIFIED
                    )

                    while (cursor.moveToNext()) {
                        val mime = cursor.getString(mimeIndex) ?: ""
                        val isDirectory =
                            mime == DocumentsContract.Document.MIME_TYPE_DIR

                        items.put(JSONObject().apply {
                            put("id", cursor.getString(idIndex) ?: "")
                            put("name", cursor.getString(nameIndex) ?: "Unnamed")
                            put("mime", mime)
                            put("directory", isDirectory)
                            put(
                                "size",
                                if (isDirectory || cursor.isNull(sizeIndex)) 0L
                                else cursor.getLong(sizeIndex)
                            )
                            put(
                                "modified",
                                if (cursor.isNull(modifiedIndex)) 0L
                                else cursor.getLong(modifiedIndex)
                            )
                        })
                    }
                }

                JSONObject().apply {
                    put("currentId", currentId)
                    put("rootId", rootId)
                    put("items", items)
                }.toString()
            } catch (error: Exception) {
                JSONObject()
                    .put("error", error.message ?: "Unable to read this folder")
                    .toString()
            }
        }

        @JavascriptInterface
        fun clearSavedProject() {
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit()
                .remove(PROJECT_URI_KEY)
                .remove(PROJECT_NAME_KEY)
                .remove(PROJECT_ROOT_KEY)
                .apply()
        }
    }

    @Deprecated("Deprecated Android API, retained for compatibility")
    override fun onActivityResult(
        requestCode: Int,
        resultCode: Int,
        data: Intent?
    ) {
        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode != PICK_FOLDER_REQUEST || resultCode != RESULT_OK) return

        val uri = data?.data ?: return
        val flags = data.flags and (
            Intent.FLAG_GRANT_READ_URI_PERMISSION or
            Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        )

        try {
            contentResolver.takePersistableUriPermission(uri, flags)
        } catch (_: Exception) {
            // Some providers do not support persistable write permission.
        }

        try {
            val rootId = DocumentsContract.getTreeDocumentId(uri)
            val folderName = rootId.substringAfter(":")
                .trimEnd('/')
                .substringAfterLast('/')
                .ifBlank { "PHP Project" }

            getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit()
                .putString(PROJECT_URI_KEY, uri.toString())
                .putString(PROJECT_NAME_KEY, folderName)
                .putString(PROJECT_ROOT_KEY, rootId)
                .apply()

            val nameJson = JSONObject.quote(folderName)
            val uriJson = JSONObject.quote(uri.toString())
            val rootJson = JSONObject.quote(rootId)

            webView.post {
                webView.evaluateJavascript(
                    """
                    if (window.App) {
                        window.App.onProjectSelected(
                            $nameJson,
                            $uriJson,
                            $rootJson
                        );
                    }
                    """.trimIndent(),
                    null
                )
            }
        } catch (_: Exception) {
            webView.post {
                webView.evaluateJavascript(
                    "window.App && window.App.showProjectError('Could not access this folder');",
                    null
                )
            }
        }
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("PHPRunner")
        webView.destroy()
        super.onDestroy()
    }
}
