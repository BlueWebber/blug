import "./shared.ts"

const mainCommentForm = document.getElementById("main-comment-input") as HTMLDivElement;
const mainCommentTextarea = document.getElementById("main-comment-textarea") as HTMLTextAreaElement;
const commentsContainer = document.getElementById("comments-container") as HTMLDivElement;
const commentFormDelete = document.getElementById("comment-form-delete") as HTMLButtonElement;
const commentFormSubmit = document.getElementById("comment-form-submit") as HTMLButtonElement;
const postElem = document.getElementById("post") as HTMLDivElement;

const currentUsername = commentsContainer.getAttribute("data-username");
const currentUserId = commentsContainer.getAttribute("data-user-id");
const postId = postElem.getAttribute("data-id") as string;
const commentsMainId = postElem.getAttribute("comment-id") as string;

console.log(commentsMainId);

type Comment = {
    id: string;
    userId: string,
    username: string,
    body: string,
    comments?: Comment[];
}

const getComments = async () => {
    const commentUrl = commentsMainId ? `/posts/comments/${postId}/${commentsMainId}` : `/posts/comments/${postId}`
    const req = await fetch(commentUrl);
    const comments = await req.json();
    return comments.comments;
}

const comments: Comment[] = await getComments();

const scrollElemIntoView = (e: HTMLElement) => {
    e.scrollIntoView({
        behavior: "smooth",
        block: "center",
    });
}

const sendComment = async (parentId: string, body: string) => {
    const parentComment = parentId === postId ? {} : {parentCommentId: parentId}
    try {
        const response = await fetch(`/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...parentComment,
                body
            })
        });

        if (response.ok) {
            const json = await response.json();
            return json;
        }

        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

const editComment = async (commentId: string, body: string) => {
    try {
        const response = await fetch(`/posts/${postId}/comment/${commentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                body
            })
        });

        if (response.ok) {
            const json = await response.json();
            return json;
        }
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

const deleteComment = async (commentId: string) => {
    try {
        const response = await fetch(`/posts/${postId}/comment/${commentId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (response.ok) {
            return true
        }
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

const createCommentElem = async (commentId: string, userId: string, username: string, body: string, send?: boolean, parentId?: string) => {
    const isOwn = userId === currentUserId;
    const commentDiv = document.createElement("div");
    commentDiv.classList.add("comment");

    if (send) {
        const serverComment = await sendComment(parentId || postId, body);
        commentId = serverComment?.id
    }

    commentDiv.setAttribute("data-id", commentId);

    const usernameAnchor = document.createElement("a");
    usernameAnchor.href = `/profiles/${userId}`;
    usernameAnchor.innerText = username;

    const bodyParagraph = document.createElement("p");
    bodyParagraph.innerText = body;

    const hr = document.createElement("hr");

    const commentButtons = document.createElement("div");
    commentButtons.classList.add("comment-buttons");

    const replyButton = document.createElement("button");
    replyButton.classList.add("reply");
    replyButton.innerText = "↪";

    replyButton.onclick = async () => {
        if (!currentUserId) {
            return window.location.href = "/login"
        }
        const newComment = await createCommentElem("temp", currentUserId!, currentUsername!, "");
        newComment.classList.toggle("editing");
        const acceptButton = newComment.querySelector(".edit") as HTMLButtonElement;
        const cancelButton = newComment.querySelector(".delete") as HTMLButtonElement;
        const buttonDiv = newComment.querySelector(".comment-buttons") as HTMLDivElement;
        const textArea = newComment.querySelector("textarea") as HTMLTextAreaElement;
        const commentBody = newComment.querySelector("p") as HTMLParagraphElement;

        acceptButton.onclick = async () => {
            buttonDiv.classList.toggle("loading");
            const comment = await sendComment(commentId, textArea.value);
            buttonDiv.classList.toggle("loading");
            commentBody.innerText = textArea.value;
            newComment.classList.toggle("editing");
        };

        cancelButton.onclick = () => {
            newComment.remove()
        };

        commentDiv.appendChild(newComment);
        scrollElemIntoView(newComment);
    }

    const editButton = document.createElement("button");
    editButton.classList.add("edit");
    editButton.innerText = "✎";

    const deleteButton = document.createElement("button");
    deleteButton.classList.add("delete");
    deleteButton.innerText = "✖";

    const editTextarea = document.createElement("textarea");

    commentButtons.appendChild(replyButton);
    if (isOwn) {
        commentButtons.append(editButton, deleteButton);
        
        editButton.onclick = async () => {
            if (commentDiv.classList.contains("editing")) {
               bodyParagraph.innerText = editTextarea.value;
               await editComment(commentId, editTextarea.value);
            }
            commentDiv.classList.toggle("editing");
        };
        
        deleteButton.onclick = async () => {
            if (commentDiv.classList.contains("editing")) {
                return commentDiv.classList.toggle("editing");
            }
            commentDiv.remove();
            await deleteComment(commentId);
        }

    }
    
    commentDiv.append(usernameAnchor);
    
    if (isOwn) {
        commentDiv.append(editTextarea);
        editTextarea.value = body;
    }

    commentDiv.append(bodyParagraph, commentButtons, hr);

    return commentDiv;
}

const createComments = async (level: number, parentElem: HTMLDivElement, commentArr: Comment[], previousLevelId: string) => {
    for (const comment of commentArr) {
        if (level === 1 && comment.comments) {
            const restElem = document.createElement("a");
            restElem.href = `/posts/${postId}?commentId=${previousLevelId}`;
            restElem.innerText = "Full Conversation";
            return parentElem.appendChild(restElem);
        } else {
            const commentElem = await createCommentElem(comment.id, comment.userId, comment.username, comment.body);
            parentElem.appendChild(commentElem);

            if (comment.comments) {
                createComments(level + 1, commentElem, comment.comments, comment.id);
            }
        }
    }
}
if (comments) {
    await createComments(0, commentsContainer, comments, "");
}

mainCommentForm.onclick = () => {
    if (!currentUserId) {
        return window.location.href = "/login"
    }
}

commentFormSubmit.onclick = async (e) => {
    e.preventDefault();
    if (!mainCommentTextarea.value) {
        return
    }
    const comment = await createCommentElem("temp", currentUserId!, currentUsername!, mainCommentTextarea.value, true, postId);
    commentsContainer.appendChild(comment);
    scrollElemIntoView(comment);
    mainCommentTextarea.value = "";
}

commentFormDelete.onclick = (e) => {
    e.preventDefault();
    mainCommentTextarea.value = "";
}