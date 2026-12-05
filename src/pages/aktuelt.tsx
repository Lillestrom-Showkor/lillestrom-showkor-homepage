import React from 'react';

import Layout from 'src/components/DefaultLayout';
import { getAllPosts } from 'src/lib/api';
import Post from 'src/interfaces/post';
import PostPreview from 'src/components/PostPreview';

import style from 'src/styles/pages/blog.module.scss';
import ContentMeta from 'src/components/ContentMeta';

type Props = {
  allPosts: Omit<Post, 'content'>[];
};

export default function Blog({ allPosts }: Props) {
  return (
    <Layout className={style.blog}>
      <ContentMeta
        title={`Aktuelt`}
        description={'Nytt fra Lillestrøm Showkor: konserter, åpne øvelser og opptak av nye sangere.'}
        path={'/aktuelt'}
      />
      <h1 className={style.heading}>Aktuelt</h1>
      {allPosts.map((post) => (
        <PostPreview
          className={style.postPrev}
          key={post.slug}
          title={post.title}
          coverImage={post.image}
          date={post.date}
          slug={post.slug}
          excerpt={post.excerpt}
          imageAlt={post.imageAlt}
        />
      ))}
    </Layout>
  );
}

export const getStaticProps = async () => {
  const allPosts = (await getAllPosts()).map(({ content, ...post }) => post);

  return {
    props: { allPosts },
  };
};
