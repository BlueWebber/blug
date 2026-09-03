const registerForm = document.getElementById("register-form-element") as HTMLFormElement;
const registerButton = document.getElementById("submit") as HTMLButtonElement;
const message = document.getElementById("message") as HTMLLabelElement;

registerForm.onsubmit = async (event) => {
    event.preventDefault();
    registerButton.classList.toggle("loading");
    const formData = Object.fromEntries((new FormData(registerForm)).entries()) as Record<string, string>;

    if (formData["password"] !== formData["confirm-password"]) {
        message.innerText = "Passwords must match!";
        registerButton.classList.toggle("loading");
        return;
    }

    delete formData["confirm-password"];

    try {
        const response = await fetch('/profiles/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const json = await response.json();
            message.innerText = json.message;
        } else {
            window.location.href = "/"
        }
    
    } catch (error) {
        message.innerText = "Internal Error";
        console.log(error);
    }

    registerButton.classList.toggle("loading");
}