import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center lg:py-36">
      <p className="eyebrow">Page not found</p>
      <h1 className="display mt-3 text-[2.6rem] lg:text-[3.6rem]">This page has moved on.</h1>
      <p className="lede mx-auto mt-4 max-w-md">The piece or page you were looking for is no longer here.</p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/shop" className="btn">
          Shop all pieces
        </Link>
        <Link href="/" className="btn btn-outline">
          Return home
        </Link>
      </div>
    </div>
  );
}
