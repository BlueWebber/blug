type EmojiEvent = Event & {
    detail: {
        unicode: string
    }
}

const mainElement = document.querySelector("main") as HTMLElement;
const reactionDivs = document.querySelectorAll(".reactions") as NodeListOf<HTMLDivElement>;
const reactionButtons = document.querySelectorAll(".reactions > *") as NodeListOf<HTMLSpanElement>;
const emojiPickerDiv = document.getElementById('emoji-picker-div') as HTMLDivElement;
const emojiPicker = document.getElementById('emoji-picker') as  HTMLElement;

const findEmoji = (reactionDiv: HTMLDivElement, emoji: string): HTMLSpanElement | null => {
    let reaction: HTMLSpanElement | null = null;
    (reactionDiv.childNodes as NodeListOf<HTMLSpanElement>).forEach(elem => {
        if (elem.getAttribute("data-reaction") === emoji) {
            reaction = elem;
        }
    })
    return reaction;
}

const emojiEventListener = (postId: string) => {
    let reactionDiv: HTMLDivElement;
    reactionDivs.forEach((elem) => {
        if (elem.getAttribute("data-for") === postId) {
            reactionDiv = elem;
        }
    })
    
    return (event: EmojiEvent) => {
        if (findEmoji(reactionDiv, event.detail.unicode)) {
            return;
        }

        fetch(`/posts/reaction/${postId}`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                emoji: event.detail.unicode
            })
        })

        let emojiSpan = findEmoji(reactionDiv as HTMLDivElement, event.detail.unicode);
        if (emojiSpan) {
          const count = parseInt(emojiSpan.getAttribute("data-count") as string);
          emojiSpan.setAttribute("data-count", (count + 1).toString());
          emojiSpan.innerHTML = `${event.detail} ${count + 1}`;
          emojiSpan.classList.toggle("own-reaction");
        } else {
            emojiSpan = document.createElement("span");
            emojiSpan.classList.add("own-reaction");
            emojiSpan.setAttribute("data-count", "1");
            emojiSpan.setAttribute("data-reactiton", event.detail.unicode);
            emojiSpan.setAttribute("data-for", postId);
            emojiSpan.onclick = reactionOnClick(emojiSpan);
            emojiSpan.innerHTML = `${event.detail.unicode} 1`;
            reactionDiv.prepend(emojiSpan);
        }
        emojiPickerDiv.classList.toggle("visible");
    }
};

const reactionOnClick = (reaction: HTMLSpanElement) => () => {
        if (reaction.getAttribute("data-reaction")) {
            fetch(`/posts/reaction/${reaction.getAttribute("data-for")}`, {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    emoji: reaction.getAttribute("data-reaction")
                })
            })
        }

        if (reaction.classList.contains("add-reaction")) {
            emojiPickerDiv.classList.toggle("visible");
            mainElement.classList.toggle("shaded");
            const eventListener = emojiEventListener(reaction.getAttribute("data-for") as string) as EventListener;
            emojiPicker.addEventListener('emoji-click', eventListener);

            emojiPickerDiv.onclick = () => {
                emojiPickerDiv.classList.toggle("visible");
                mainElement.classList.toggle("shaded");
                emojiPicker.removeEventListener('emoji-click', eventListener);
            }
            return;
        }

        const emoji = reaction.getAttribute("data-reaction");
        const count = parseInt(reaction.getAttribute("data-count") as string);

        if (reaction.classList.contains("own-reaction")) {
            if (count === 1) {
                return reaction.remove();
            }
            reaction.setAttribute("data-count", (count - 1).toString());
            reaction.innerHTML = `${emoji} ${count - 1}`;
            reaction.classList.toggle("own-reaction");
            return;
        }
        reaction.setAttribute("data-count", (count + 1).toString());
        reaction.innerHTML = `${emoji} ${count + 1}`;
        reaction.classList.toggle("own-reaction");
    }

reactionButtons.forEach((reaction) => {
    reaction.onclick = reactionOnClick(reaction);
})
