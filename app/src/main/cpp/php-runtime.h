#pragma once

#include <string>

bool php_runtime_start(const std::string& projectPath);
void php_runtime_stop();
