type reaction = {
  emoji: string;
  count: number;
  isOwn?: boolean;
};

type post = {
  title: string;
  excerpt: string;
  body: string;
  imgUrl: string;
  imgAlt: string;
  commentCount: number;
  id: string;
  reactions?: reaction[];
};

const postExample: post = {
    title: "lorem ipsum lorem ipsum lorem ipsum",
    excerpt: "lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum",
    body: "<h2>lorem ipsum</h2> <p>lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsumlorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum </p> <p>lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum</p>",
    imgUrl: "/public/sapphire.png",
    imgAlt: "hello hello",
    id: "123",
    commentCount: 1,
    reactions: [
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "💗", count: 1},
      {emoji: "😀", count: 3, isOwn: true}
    ]
  };

const posts: post[] = Array(10).fill(postExample);

import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const postsRouter = Router();
postsRouter.use('/static', expressStatic(staticFiles));
postsRouter.use('/js', expressStatic(js));
postsRouter.use('/css', expressStatic(css));

postsRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Posts", posts}));
});

postsRouter.get('/:postId', (req, res) => {
  const postId: string | null = req.params['postId'];
  const postInDb = postExample;
  const postTitle = postInDb.title.split(' ').slice(0, 4).join(' ') + '...';

  if (postId && postId === postInDb.id) {
    return res.send(renderFile(pathJoin(html, 'post.pug'), {title: postTitle, post: postInDb}));
  }
})

export { postsRouter as default };