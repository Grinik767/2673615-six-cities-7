import { useEffect } from 'react';
import CardList from '../../components/card-list/card-list';
import CitiesList from '../../components/cities-list/cities-list';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchOffers } from '../../store/action';
import { getIsAuthorized } from '../../store/user-process/selectors';

const Main = (): JSX.Element => {
  const dispatch = useAppDispatch();
  const isAuthorized = useAppSelector(getIsAuthorized);

  useEffect(() => {
    dispatch(fetchOffers());
  }, [dispatch, isAuthorized]);

  return (
    <main className="page__main page__main--index">
      <h1 className="visually-hidden">Cities</h1>
      <div className="tabs">
        <section className="locations container">
          <CitiesList />
        </section>
      </div>
      <div className="cities">
        <CardList />
      </div>
    </main>
  );
};

export default Main;
