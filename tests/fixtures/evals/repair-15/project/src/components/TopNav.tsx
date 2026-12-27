const links = ['Inventory', 'Orders', 'Help'];

export function TopNav() {
  return (
    <nav className="top-nav" aria-label="Main menu">
      {links.map(link => <a key={link} href={'#' + link.toLowerCase()}>{link}</a>)}
    </nav>
  );
}
