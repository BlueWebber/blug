import { getFormData } from "./shared.ts";

const postForm = document.getElementById('post') as HTMLFormElement;
const postButton = document.getElementById('post-button') as HTMLButtonElement;
const postStatus = document.getElementById('post-status') as HTMLLabelElement;

postForm.onsubmit = async (event) => {
  event.preventDefault();
  postButton.classList.toggle('loading');
  const formData = getFormData<string>(postForm);
  
  try {
    const response = await fetch('/admin/post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData)
    });

    if (!response.ok) {
      const json = await response.json();
      postStatus.innerHTML = json.message;
    } else {
      postStatus.innerHTML = "Posted Successfully";
    }
    
  } catch (error) {
    postStatus.innerHTML = "Internal Error";
    console.log(error);
  }
  postButton.classList.toggle('loading');
}


const mediaForm = document.getElementById('media') as HTMLFormElement;
const mediaStatus = document.getElementById('media-status') as HTMLLabelElement;
const uploadButton = document.getElementById('upload-button') as HTMLButtonElement;

mediaForm.onsubmit = async (event) => {
  event.preventDefault(); 
  uploadButton.classList.toggle('loading');

  const formData = new FormData(mediaForm); 
  const response = await fetch('/media/admin', {
    method: 'POST',
    body: formData
  });

  try {
    if (response.ok) {
      mediaStatus.innerHTML = "Upload Success"
    } else {
      mediaStatus.innerHTML = "Upload Failed"
    }
  } catch (e) {
    mediaStatus.innerHTML = "Internal Error"
    console.log(e);
  }

  uploadButton.classList.toggle('loading');
};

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