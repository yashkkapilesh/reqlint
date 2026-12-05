# VHS script for the README demo GIF. Install vhs (https://github.com/charmbracelet/vhs) and run:
#   vhs docs/demo.tape
Output docs/demo.gif
Set Shell "bash"
Set FontSize 15
Set Width 1200
Set Height 720
Set Theme "GitHub Dark"
Set TypingSpeed 40ms

Type "npx reqlint examples/messy-brd.md --fix-suggestions"
Sleep 400ms
Enter
Sleep 4s
Type "npx reqlint examples/clean-ears-spec.md --preset strict --badge"
Sleep 400ms
Enter
Sleep 3s
