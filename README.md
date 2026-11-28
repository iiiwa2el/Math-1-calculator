# Math.one — Mathematics 1

An interactive study website for topics from the first five Mathematics 1 lectures. It uses plain HTML, CSS, and JavaScript and requires no package installation.

## Run locally

Open `index.html` in a browser. In VS Code, you can also install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.

## Tools

- **Lecture 1:** Function composition, inverse linear and power functions on the principal branch, domain checks, numerical range estimates, and symmetry hints.
- **Lecture 2:** One-sided and two-sided limits, limits at ±∞, and numerical continuity checks with possible discontinuity classifications.
- **Lecture 3:** Trigonometric and reciprocal trigonometric functions, exponential and logarithmic functions, and hyperbolic functions.
- **Lecture 4:** Inverse trigonometric and hyperbolic functions, and inverses of exponential and logarithmic functions.
- **Lecture 5:** Symbolic differentiation with sum, product, quotient, power, trigonometric, exponential, logarithmic, hyperbolic, and chain rules.
- **Lecture 3–4 graph explorer:** Interactive plots for sin, cos, tan, cot, sec, csc, the principal branches of sin⁻¹, cos⁻¹, and tan⁻¹, plus exponential, logarithmic, and hyperbolic functions.

Enter expressions using `x`, parentheses, `+ - * / ^`, and functions such as `sin(x)`, `ln(x)`, and `sqrt(x)`. Derivatives are symbolic; limits, continuity, range estimates, and symmetry checks are numerical and should be treated as study aids rather than proofs.

The original course PDFs are kept separately and are not part of this repository.

## Solve a question from an image with AI

The photo controls pass the image and the values in the selected calculator card to a separate server-side Worker when the user presses a calculator button. The browser never receives an AI API token. GitHub Pages serves only the website files, so the AI Worker must be deployed separately.

1. Sign in to a Cloudflare account and keep it on the Free plan. Workers AI has a daily free allocation; if it is used up, requests stop until the allowance resets. Do not enable a paid plan unless the account owner and a parent or guardian approve it.
2. From a terminal in this folder, run `cd worker`, then `npx wrangler login` and `npx wrangler deploy`.
3. Copy the `workers.dev` URL shown after deployment and add `/solve` to it.
4. Put that public Worker URL in `ai-config.js` as the value of `window.MATH_ONE_AI_ENDPOINT`, then publish the website files to GitHub Pages.

The Worker accepts browser requests only from the GitHub Pages site and local VS Code Live Server, limits image size, applies an approximate request limit, and does not save submitted images to storage. Image solving sends the selected photo to Cloudflare Workers AI only after the user presses a calculator button. The selected vision model is Gemma 4 26B A4B.

## GitHub Pages

In the repository, open **Settings → Pages**. Select deployment from the `main` branch and the `/ (root)` folder, then save. Share the Pages URL after deployment completes.
