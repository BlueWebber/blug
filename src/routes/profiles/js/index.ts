const bioBox = document.getElementById("bio") as HTMLDivElement;
const editBioButton = document.getElementById("edit-bio") as HTMLButtonElement;
const cancelBioButton = document.getElementById("cancel-bio") as HTMLButtonElement;
const editBioTextarea = document.getElementById("edit-bio-textarea") as HTMLTextAreaElement;
const bioText = document.getElementById("bio-text") as HTMLParagraphElement;

let editing = false;

editBioButton.onclick = async () => {
    if (editing) {
        if (editBioTextarea.value === bioText.innerText) {
            return;
        }
        bioBox.classList.toggle("loading");
        await fetch('/profiles/me/edit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                bio: editBioTextarea.value
            })
        })
        bioBox.classList.toggle("loading");
        editing = false;
    } else {
        editing = true;
        setTimeout(() => {
            editBioTextarea.focus();
            editBioTextarea.setSelectionRange(bioText.innerText.length, bioText.innerText.length);
        }, 50);
    }
    bioText.innerText = editBioTextarea.value;
    bioBox.classList.toggle("editing");
}

cancelBioButton.onclick = () => {
    editBioTextarea.value = bioText.innerText;
    bioBox.classList.toggle("editing");
    editing = false;
}
