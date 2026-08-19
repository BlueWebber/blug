import { getFormData } from "./shared.ts";
const form = document.getElementById('form-data') as HTMLFormElement;
const message = document.getElementById('message') as HTMLLabelElement;
const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submitBtn.classList.toggle('loading');

  const formData = getFormData<string>(form);

  try {
    const response = await fetch('/admin/login', {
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
      window.location.href = "/admin/panel"
    }
    
  } catch (error) {
    message.innerText = "Internal Error";
    console.log(error);
  }

  submitBtn.classList.toggle("loading");
});