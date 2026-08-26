const loginForm = document.getElementById("login-form-element") as HTMLFormElement;
const loginButton = document.getElementById("submit") as HTMLButtonElement;
const message = document.getElementById("message") as HTMLLabelElement;

loginForm.onsubmit = async (event) => {
    event.preventDefault();
    loginButton.classList.toggle("loading");
    const formData = Object.fromEntries((new FormData(loginForm)).entries()) as Record<string, string>;

    try {
        const response = await fetch('/profiles/login', {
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

    loginButton.classList.toggle("loading");
}