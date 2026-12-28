# Source from Rupee-Riser. Use the installed SDK and preserve the Android debug signing identity.
tools_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/node_modules/.tools"
if [ -x "$tools_root/jdk/bin/java" ]; then export JAVA_HOME="$tools_root/jdk"; fi
export ANDROID_HOME="${ANDROID_HOME:-$tools_root/sdk}"
export ANDROID_USER_HOME="${ANDROID_USER_HOME:-$HOME/.android}"
export GRADLE_USER_HOME="$tools_root/gradle"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
