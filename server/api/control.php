<?php

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

$base = dirname(__DIR__, 2);
$log = $base . "/storage/logs/php-server.log";
$pidFile = $base . "/storage/logs/php-server.pid";

function respond($success, $message, $extra = []) {
    echo json_encode(
        array_merge([
            "success" => $success,
            "message" => $message
        ], $extra),
        JSON_PRETTY_PRINT
    );
    exit;
}

$action = $_GET["action"] ?? "";

if ($action === "status") {
    $running = false;

    if (file_exists($pidFile)) {
        $pid = trim(file_get_contents($pidFile));
        exec("kill -0 " . escapeshellarg($pid) . " 2>/dev/null", $output, $code);
        $running = ($code === 0);
    }

    respond(true, "Status berhasil diambil", [
        "running" => $running,
        "pid" => $running ? trim(file_get_contents($pidFile)) : null
    ]);
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(false, "Metode tidak diizinkan");
}

$data = json_decode(file_get_contents("php://input"), true) ?? [];

if ($action === "start") {
    $root = realpath($data["path"] ?? "");
    $port = (int)($data["port"] ?? 8000);

    if (!$root || !is_dir($root)) {
        respond(false, "Folder proyek tidak ditemukan");
    }

    if ($port < 1024 || $port > 65535) {
        respond(false, "Port tidak valid");
    }

    if (file_exists($pidFile)) {
        $oldPid = trim(file_get_contents($pidFile));
        exec("kill -0 " . escapeshellarg($oldPid) . " 2>/dev/null", $output, $code);

        if ($code === 0) {
            respond(false, "Server sudah berjalan");
        }

        unlink($pidFile);
    }

    $command = "php -S 127.0.0.1:$port -t "
        . escapeshellarg($root)
        . " >> " . escapeshellarg($log)
        . " 2>&1 & echo $!";

    exec($command, $output);

    $pid = trim($output[0] ?? "");

    if (!ctype_digit($pid)) {
        respond(false, "Gagal menjalankan PHP server");
    }

    file_put_contents($pidFile, $pid);

    respond(true, "PHP server berhasil dimulai", [
        "running" => true,
        "pid" => $pid,
        "url" => "http://127.0.0.1:$port"
    ]);
}

if ($action === "stop") {
    if (!file_exists($pidFile)) {
        respond(false, "Server tidak berjalan");
    }

    $pid = trim(file_get_contents($pidFile));

    if (ctype_digit($pid)) {
        exec("kill " . escapeshellarg($pid) . " 2>/dev/null");
    }

    unlink($pidFile);

    respond(true, "PHP server dihentikan", [
        "running" => false
    ]);
}

respond(false, "Aksi tidak dikenal");
