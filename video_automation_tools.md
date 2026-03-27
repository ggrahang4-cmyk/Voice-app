# Programmatic Video & Animation Automation Tools

This document contains notes on the capabilities, costs, and workflows for automating video creation (Reels, TikToks, Shorts) using AI and programmatic frameworks.

## 1. Manim (Best for Technical Explanations & Diagrams)
Built by 3Blue1Brown, Manim is a Python library that draws incredibly complex math, physics, or data animations purely via code.

*   **Capabilities:** Spectacular for visually explaining concepts, diagrams, flowcharts, or app architecture. Very rigid, highly precise, and academic.
*   **Aspect Ratio & Length:** Default is 16:9 (1080p or 4K). You can easily configure it to 9:16 for vertical shorts. No limit on video length (only limited by your computer's render time).
*   **Automation via AI:** Very good. Because it is pure Python, AI models can write perfect Manim scripts (e.g., `scene.py`).
*   **Cost:** 100% Free and Open Source.
*   **Prerequisites to install:** Python, FFmpeg, and LaTeX (for text/math formatting).
*   **Workflow:** AI writes a Python script -> You run `manim -pql scene.py` -> Video renders locally.

## 2. Remotion (Best for Fast, Flashy Social Media Reels)
Remotion allows you to build videos using React (HTML, CSS, JavaScript). You use web development code to create animations that render into MP4s.

*   **Capabilities:** Incredible for modern social media. Perfect for "Alex Hormozi" style captions, bouncing text, drop shadows, and popping images using CSS physics and `spring` animations.
*   **Automation via AI:** 10 out of 10. AI models excel at writing React and CSS.
*   **Cost:** Free for individuals and small companies (under 3 employees).
*   **Workflow:** AI writes a React Component -> You run `npm run build` -> Video renders flawlessly.

## 3. Adobe After Effects (The Heavyweight for Complex Motion Graphics)
The industry standard for 2D animation and complex motion graphics.

*   **Capabilities:** Peerless. You can generate hundreds of dynamic text layers, track motion paths, and link animations to audio waveforms.
*   **Automation via AI:** Extremely powerful. After Effects uses ExtendScript (`.jsx` files). AI can instantly generate scripts that build entire, complex visual compositions from scratch without manual keyframing.
*   **Cost:** $22.99 / month (Subscription model).

## 4. DaVinci Resolve / Fusion (Best Free Professional NLE)
A professional Non-Linear Editor with a built-in node-based compositor (Fusion).

*   **Capabilities:** Incredible for traditional video editing, color grading, and timeline assembly.
*   **Automation via AI:** Limited mostly to timeline management (importing clips, adding transitions, dropping pre-made templates). Generating highly custom, dynamic animations from scratch via its Python API is difficult compared to AE or Remotion.
*   **Cost:** Free (Studio version is a one-time fee of $295).

## Summary Recommendation
*   For **Mathematical/Technical Diagrams:** Use **Manim**.
*   For **Fast-paced, Flashy Social Media Reels at Scale:** Use **Remotion**.
*   For **Highly Custom, Cinematic Motion Graphics:** Use **After Effects** (with ExtendScript).
*   For **Traditional Video Assembly (on a budget):** Use **DaVinci Resolve** Python API.
