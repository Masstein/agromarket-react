// inCart — сколько штук уже в корзине (необязательно); stock — остаток на складе (необязательно)
function ProductCard({ product, onAdd, featured, inCart = 0 }) {
  const soldOut = product.stock === 0;
  const limitReached = product.stock !== undefined && inCart >= product.stock;

  return (
    <article data-testid="product-card" className={featured ? 'card card--featured' : 'card'}>
      {featured && <span className="badge">Товар недели</span>}
      <img src={product.image} alt={product.name} />
      <h3>{product.name}</h3>
      <p>{product.price} тг</p>
      {soldOut ? (
        <button type="button" disabled>Нет в наличии</button>
      ) : (
        <button type="button" onClick={() => onAdd(product)} disabled={limitReached}>В корзину</button>
      )}
      {inCart > 0 && <span className="in-cart"> В корзине: {inCart}</span>}
    </article>
  );
}

export default ProductCard;
