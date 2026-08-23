const changePfpPrompt = document.getElementById("change-pfp-prompt") as HTMLDivElement;
const changePfpInput = document.getElementById("pfp-input") as HTMLInputElement;
const changePfpButton = document.getElementById("change-pfp-button") as HTMLButtonElement;
const pfpPreview = document.getElementById("pfp-preview") as HTMLImageElement;
const pfpSize = document.getElementById("pfp-size") as HTMLInputElement;
const pfpAcceptButton = document.getElementById("accept-pfp") as HTMLButtonElement;
const pfpCancelButton = document.getElementById("cancel-pfp") as HTMLButtonElement;

let pfpFile: File | null = null;
let pfpZoom = "0";

const toggleCustomize = (file?: File) => {
    if (file) {
        changePfpPrompt.classList.add("customize");
        changePfpPrompt.onclick = () => {};
        const objectUrl = URL.createObjectURL(file); 
        pfpPreview.src = objectUrl;
        pfpPreview.onload = () => {
            URL.revokeObjectURL(objectUrl);
            pfpFile = file;
        };
    } else {
        pfpPreview.src = "/public/folder.png";
        changePfpPrompt.classList.remove("customize");
        changePfpPrompt.onclick = () => changePfpPrompt.classList.add("closed");
        changePfpInput.files = null;
        pfpFile = null;
    }
}

changePfpInput.onclick = (e) => {
    e.stopPropagation();
}

changePfpButton.onclick = () => changePfpPrompt.classList.remove("closed");

changePfpPrompt.onclick = () => changePfpPrompt.classList.add("closed");

pfpCancelButton.onclick = () => {
    toggleCustomize()
    changePfpPrompt.classList.add("closed");
};

changePfpInput.addEventListener('change', () => {
  if (!changePfpInput.files) {
    toggleCustomize();
  }

  const file = changePfpInput.files; // Get the selected file

  if (file && file[0]) {
    toggleCustomize(file[0]);
  } else {
    toggleCustomize();
  }
});

pfpSize.addEventListener("change", () => {
    console.log(pfpSize.value);
    pfpZoom = pfpSize.value;
    pfpPreview.style.width = `${pfpZoom}%`;
    pfpPreview.style.height = `${pfpZoom}%`;
})