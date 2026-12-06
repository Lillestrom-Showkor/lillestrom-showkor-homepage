import AktueltPage from 'src/components/AktueltPage';
import { getAllPosts } from 'src/lib/api';
import { pageCount, postsOnPage } from 'src/lib/pagination';

export default AktueltPage;

export const getStaticProps = async () => {
  const allPosts = (await getAllPosts()).map(({ content, ...post }) => post);

  return {
    props: { posts: postsOnPage(allPosts, 1), page: 1, totalPages: pageCount(allPosts.length) },
  };
};
