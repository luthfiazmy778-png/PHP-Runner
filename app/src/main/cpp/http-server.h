#pragma once

#include <string>

bool http_server_start(const std::string& projectPath, int port);
void http_server_stop();
