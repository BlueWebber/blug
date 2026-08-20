const mediaForm = document.getElementById('media') as HTMLFormElement;
const mediaStatus = document.getElementById('media-status') as HTMLLabelElement;
const uploadButton = document.getElementById('upload-button') as HTMLButtonElement;

mediaForm.addEventListener('submit', async (event) => {
  event.preventDefault(); 
  uploadButton.classList.toggle('loading');

  const formData = new FormData(mediaForm); 
  const response = await fetch('/media/admin', {
    method: 'POST',
    body: formData // No headers needed; Fetch sets multipart/form-data automatically
  });
  if (response.ok) {
    mediaStatus.innerHTML = "Upload Success"
  } else {
    mediaStatus.innerHTML = "Upload Failed"
  }

  uploadButton.classList.toggle('loading');
});

const mediaList = document.getElementById('media-list') as HTMLDivElement;
const mediaReload = document.getElementById('media-reload') as HTMLButtonElement;

const loadMedia = async () => {
  const filesRequest = await fetch("/media/all");
  const files: string[] = (await filesRequest.json()).files;
  
  mediaReload.classList.toggle('loading');
  mediaList.replaceChildren();
  files.forEach((media) => {
    const container = document.createElement('div');

    const listItem = document.createElement('a');
    const href = `/media/${media}`
    listItem.href = href;
    listItem.innerHTML = media;
    
    const deleteButton = document.createElement('button');
    deleteButton.innerHTML = "🗑️";
    deleteButton.onclick = (e) => {
      e.preventDefault();
      fetch(href, { method: 'DELETE' });
      container.remove();
    };

    container.append(listItem, deleteButton);
    mediaList.appendChild(container);
  })
  mediaReload.classList.toggle('loading');
}

mediaReload.onclick = (e) => {
  e.preventDefault();
  loadMedia();
};

loadMedia();