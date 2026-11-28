# Haunted Tag — Quest 3 APK

A small, single-player standalone Quest horror prototype:
- WebXR immersive VR through the webxr-to-native Android/OpenXR runtime.
- Two tracked spherical controller hands.
- Gorilla-style arm-push locomotion, implemented in JavaScript for WebXR.
- One simple monster that follows the player around a dark forest.
- No multiplayer, menus, guns, or extra systems in this first build.

## Important locomotion note

The linked [Another-Axiom/GorillaLocomotion](https://github.com/Another-Axiom/GorillaLocomotion)
repository is a Unity C# package. It cannot be loaded directly into this
WebXR-native APK because this project is not running Unity. The movement
in `game/main.js` is a WebXR JavaScript port of the same hand-contact /
push-off style, not the original Unity `GorillaLocomotion.Player` class.
The source project is MIT licensed; see its repository for the original
code and license.

## Build

The workflow at `.github/workflows/haunted-tag-apk.yml` runs on pushes to
the `haunted-tag-quest3` branch or manually. It checks out the pinned
webxr-to-native runtime, builds a Quest Android APK, and uploads
`HauntedTag-Quest3-APK` as a GitHub Actions artifact.

The build uses a temporary signing key generated for that workflow run.
Because it is temporary, a later APK built by another run will not install
as an in-place update over this one; uninstall the earlier build first.

## Test

Install the APK on a Meta Quest 3 and launch **Haunted Tag**. The app should
start directly in immersive VR. Put your controller hands against the floor,
trees, or cabin and push away to move. The monster follows the player's
head position. If it catches the player, the scene resets.

This is an early prototype and still needs in-headset testing. Collision
movement, comfort, and performance may need tuning on the actual headset.
