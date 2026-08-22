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


type Post = {
  id: string;
  thumbnailUrl: string;
  title: string;
  body: string;
}

const editPostForm = document.getElementById("edit-post") as HTMLFormElement;
const postSelector = document.getElementById("post-selector") as HTMLSelectElement;
const editPostStatus = document.getElementById("edit-post-status") as HTMLLabelElement
const editPostButton = document.getElementById('edit-post-button') as HTMLButtonElement;
const reloadPosts = document.getElementById('reload-posts') as HTMLButtonElement;
const postDeleteButton = document.getElementById('post-delete-button') as HTMLButtonElement;
let posts: Post[] = [];

const selectPost = (currentPost: Post) => {
  postSelector.value = currentPost.id;
  (editPostForm.querySelector('input[name="title"]') as HTMLInputElement).value = currentPost.title;
  (editPostForm.querySelector('input[name="thumbnailUrl"]') as HTMLInputElement).value = currentPost.thumbnailUrl;
  (editPostForm.querySelector('textarea[name="body"]') as HTMLInputElement).value = currentPost.body;
}

const loadPosts = async () => {
  reloadPosts.classList.toggle('loading');
  const postsRequest = await fetch("/posts/all");
  posts = (await postsRequest.json())["posts"];
  postSelector.replaceChildren();

  posts.forEach((post) => {
    const postSelect = document.createElement("option");
    postSelect.value = post.id;
    postSelect.innerHTML = post.title;
    postSelector.appendChild(postSelect);
  });

  if (posts.length) {
     editPostForm.classList.remove("inactive");
     selectPost(posts[0]!);
  } else {
    editPostForm.classList.add("inactive");
  }

  reloadPosts.classList.toggle('loading');
}

reloadPosts.onclick = (e) => {
  e.preventDefault();
  loadPosts();
}

postDeleteButton.onclick = async (e) => {
  e.preventDefault();
  postDeleteButton.classList.toggle('loading');
  await fetch(`/admin/post/${postSelector.value}`, {
    method: "DELETE"
  });
  postDeleteButton.classList.toggle('loading');
  editPostStatus.innerHTML = "Post Deleted Successfully"
}



await loadPosts();

postSelector.addEventListener('change', () => {
    const selectedValue = postSelector.value;
    const currentPost = posts.find(p => p.id === selectedValue)!;
    selectPost(currentPost);
});

editPostForm.onsubmit = async (event) => {
  event.preventDefault();
  editPostButton.classList.toggle('loading');
  const formData = getFormData<string>(editPostForm);
  const selectedPost = postSelector.value;

  try {
    const response = await fetch(`/admin/post/${selectedPost}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData)
    });

    if (!response.ok) {
      const json = await response.json();
      editPostStatus.innerHTML = json.message;
    } else {
      editPostStatus.innerHTML = "Edited Post Successfully";
    }
    
  } catch (error) {
    editPostStatus.innerHTML = "Internal Error";
    console.log(error);
  }
  editPostButton.classList.toggle('loading');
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