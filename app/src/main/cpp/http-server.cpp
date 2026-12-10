#include "http-server.h"

#include <android/log.h>
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

#include <atomic>
#include <string>
#include <thread>
#include <mutex>

#define TAG "PHP_HTTP"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, TAG, __VA_ARGS__)

static std::atomic<bool> running(false);
static std::atomic<int> serverSocket(-1);
static std::thread serverThread;
static std::string documentRoot;
static std::mutex serverMutex;

static void send_response(int client, const std::string& body) {
    std::string response =
        "HTTP/1.1 501 Not Implemented\r\n"
        "Content-Type: text/plain; charset=utf-8\r\n"
        "Content-Length: " + std::to_string(body.size()) + "\r\n"
        "Connection: close\r\n\r\n" + body;

    send(client, response.data(), response.size(), 0);
}

static void serve_client(int client) {
    char buffer[8192] = {};

    ssize_t received = recv(client, buffer, sizeof(buffer) - 1, 0);

    if (received <= 0) {
        close(client);
        return;
    }

    /*
     * Socket transport is prepared here.
     * PHP request lifecycle and SAPI integration
     * will be connected in the final engine implementation.
     */

    send_response(
        client,
        "PHP Runner HTTP Engine: PHP SAPI integration pending."
    );

    close(client);
}

bool http_server_start(const std::string& root, int port) {
    std::lock_guard<std::mutex> lock(serverMutex);

    if (running) return true;

    if (port < 1024 || port > 65535) return false;

    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) return false;

    int reuse = 1;
    setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &reuse, sizeof(reuse));

    sockaddr_in address{};
    address.sin_family = AF_INET;
    address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    address.sin_port = htons(port);

    if (bind(fd, reinterpret_cast<sockaddr*>(&address), sizeof(address)) < 0) {
        close(fd);
        return false;
    }

    if (listen(fd, 16) < 0) {
        close(fd);
        return false;
    }

    documentRoot = root;
    serverSocket = fd;
    running = true;

    serverThread = std::thread([] {
        while (running) {
            int client = accept(serverSocket, nullptr, nullptr);

            if (client < 0) {
                if (!running) break;
                continue;
            }

            serve_client(client);
        }
    });

    LOGI("HTTP socket listening on 127.0.0.1:%d", port);
    return true;
}

void http_server_stop() {
    std::lock_guard<std::mutex> lock(serverMutex);

    if (!running.exchange(false)) return;

    int fd = serverSocket.exchange(-1);

    if (fd >= 0) {
        shutdown(fd, SHUT_RDWR);
        close(fd);
    }

    if (serverThread.joinable()) {
        serverThread.join();
    }

    LOGI("HTTP server stopped");
}
