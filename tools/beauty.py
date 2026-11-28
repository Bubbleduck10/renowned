"""Shortcut for the basic face cam beauty filter (redness + smoothing).
The filters themselves live in face_filters.py; this is the same as:

    python face_filters.py <video> [--crop W:H:X:Y] --preset beauty [--out x.mp4]
"""
import sys
from face_filters import main

if __name__ == "__main__":
    if "--preset" not in sys.argv and "--filters" not in sys.argv and "--grid" not in sys.argv:
        sys.argv += ["--preset", "beauty"]
    main()
