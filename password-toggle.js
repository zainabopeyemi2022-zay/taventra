// ======================================
// TAVENTRA - PASSWORD VISIBILITY TOGGLE
// ======================================

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", function () {

        const passwordInput = this
            .closest(".password-wrapper")
            .querySelector("input");

        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";

        this.textContent = isHidden ? "◉" : "👁";

        this.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );

        this.setAttribute(
            "aria-pressed",
            String(isHidden)
        );

    });

});