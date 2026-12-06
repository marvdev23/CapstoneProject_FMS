import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import {
    ArrowUpRightIcon,
    ArrowRightIcon,
    SparklesIcon,
    CubeIcon,
    TruckIcon,
    ShieldCheckIcon,
    Bars3Icon,
    XMarkIcon,
    SwatchIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_PRODUCTS = [
    {
        id: 'nordic-lounge',
        name: 'Nordic Lounge Chair',
        category: 'SEATING',
        wood: 'Gmelina · Natural Matte',
        price: 12490,
        image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800',
    },
    {
        id: 'mahogany-dining',
        name: 'Artisan Dining Table',
        category: 'TABLES',
        wood: 'Solid Mahogany · Satin',
        price: 28500,
        image: 'https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?w=800',
    },
    {
        id: 'modern-bookshelf',
        name: 'Timber Display Shelf',
        category: 'STORAGE',
        wood: 'Gmelina · Warm Walnut',
        price: 18900,
        image: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800',
    },
    {
        id: 'velvet-lounge',
        name: 'Solace Accent Sofa',
        category: 'LIVING',
        wood: 'Mahogany Frame · Linen',
        price: 24800,
        image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
    },
];

const DEFAULT_CATEGORIES = [
    {
        name: 'Living Room',
        slug: 'living-room',
        count: 'Sofas & Accent Chairs',
        image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600',
    },
    {
        name: 'Dining',
        slug: 'dining',
        count: 'Tables & Dining Sets',
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600',
    },
    {
        name: 'Bedroom',
        slug: 'bedroom',
        count: 'Bed Frames & Nightstands',
        image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=600',
    },
    {
        name: 'Storage',
        slug: 'storage',
        count: 'Cabinets & Shelving',
        image: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?w=600',
    },
];

const formatPHP = (value) =>
    new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: 'PHP',
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

export default function Welcome({
    auth,
    featuredProducts = [],
    categories = [],
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const displayProducts =
        featuredProducts.length > 0 ? featuredProducts : DEFAULT_PRODUCTS;
    const displayCategories =
        categories.length > 0 ? categories : DEFAULT_CATEGORIES;

    return (
        <>
            <Head title="FMS | Handcrafted Furniture Studio" />

            <div className="min-h-screen bg-[#F8F6F2] text-[#29251F] selection:bg-[#D4B48A]/40">
                {/* ─── NAVIGATION ─── */}
                <header className="sticky top-0 z-50 border-b border-[#EAE5DC] bg-[#F8F6F2]/95 backdrop-blur-xl">
                    <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-6 lg:px-12">
                        <Link href="/" className="flex items-center gap-3">
                            <ApplicationLogo className="h-9 w-auto" />
                            <div>
                                <span className="block text-lg font-semibold tracking-[0.15em]">
                                    FMS
                                </span>
                                <span className="block text-[9px] tracking-[0.25em] text-[#9B8872]">
                                    FURNITURE STUDIO
                                </span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-10 md:flex">
                            <Link
                                href="/"
                                className="text-xs font-medium tracking-widest transition hover:text-[#927253]"
                            >
                                HOME
                            </Link>
                            <Link
                                href={route('shop.index')}
                                className="text-xs font-medium tracking-widest transition hover:text-[#927253]"
                            >
                                COLLECTION
                            </Link>
                            <a
                                href="#categories"
                                className="text-xs font-medium tracking-widest transition hover:text-[#927253]"
                            >
                                CATEGORIES
                            </a>
                            <a
                                href="#customizer"
                                className="text-xs font-medium tracking-widest transition hover:text-[#927253]"
                            >
                                CUSTOMIZE
                            </a>
                            <a
                                href="#about"
                                className="text-xs font-medium tracking-widest transition hover:text-[#927253]"
                            >
                                ABOUT
                            </a>
                        </nav>

                        <div className="flex items-center gap-3">
                            {auth?.user ? (
                                <>
                                    <Link
                                        href={route('dashboard')}
                                        className="hidden text-xs font-semibold tracking-wider text-[#493729] hover:text-[#927253] sm:block"
                                    >
                                        DASHBOARD
                                    </Link>
                                    <Link
                                        href={route('shop.index')}
                                        className="rounded-full bg-[#493729] px-5 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-[#71543C]"
                                    >
                                        Shop Now <ArrowUpRightIcon className="ml-1 inline h-4 w-4" />
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="hidden text-xs font-semibold tracking-wider text-[#493729] hover:text-[#927253] sm:block"
                                    >
                                        LOG IN
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="rounded-full bg-[#493729] px-5 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-[#71543C]"
                                    >
                                        Get Started <ArrowUpRightIcon className="ml-1 inline h-4 w-4" />
                                    </Link>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DDD5C7] text-[#493729] md:hidden"
                                aria-label="Toggle navigation menu"
                            >
                                {mobileMenuOpen ? (
                                    <XMarkIcon className="h-5 w-5" />
                                ) : (
                                    <Bars3Icon className="h-5 w-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Navigation Drawer */}
                    {mobileMenuOpen && (
                        <div className="border-t border-[#EAE5DC] bg-[#F8F6F2] px-6 py-5 md:hidden">
                            <div className="flex flex-col space-y-4">
                                <Link
                                    href="/"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs font-semibold tracking-widest"
                                >
                                    HOME
                                </Link>
                                <Link
                                    href={route('shop.index')}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs font-semibold tracking-widest"
                                >
                                    COLLECTION
                                </Link>
                                <a
                                    href="#categories"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs font-semibold tracking-widest"
                                >
                                    CATEGORIES
                                </a>
                                <a
                                    href="#customizer"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs font-semibold tracking-widest"
                                >
                                    CUSTOMIZE
                                </a>
                                <a
                                    href="#about"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="text-xs font-semibold tracking-widest"
                                >
                                    ABOUT
                                </a>
                                <div className="border-t border-[#EAE5DC] pt-3">
                                    {auth?.user ? (
                                        <Link
                                            href={route('dashboard')}
                                            className="text-xs font-semibold tracking-widest text-[#795A3F]"
                                        >
                                            GO TO DASHBOARD →
                                        </Link>
                                    ) : (
                                        <Link
                                            href={route('login')}
                                            className="text-xs font-semibold tracking-widest text-[#795A3F]"
                                        >
                                            LOG IN TO YOUR ACCOUNT →
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </header>

                {/* ─── HERO ─── */}
                <section className="mx-auto max-w-[1400px] px-5 pb-20 pt-8 lg:px-12 lg:pt-12">
                    <div className="relative min-h-[540px] overflow-hidden rounded-md bg-[#45372C] lg:min-h-[650px]">
                        <img
                            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1800"
                            alt="Handcrafted wooden living room furniture"
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                        <div className="absolute inset-0 bg-gradient-to-r from-[#211B16]/90 via-[#211B16]/60 to-[#211B16]/15" />

                        <div className="relative flex min-h-[540px] max-w-2xl flex-col justify-center px-8 py-16 text-white lg:min-h-[650px] lg:px-20">
                            <div className="mb-7 flex items-center gap-3">
                                <span className="h-px w-10 bg-[#D4B48A]" />
                                <span className="text-[10px] font-semibold tracking-[0.35em] text-[#E3C9A8]">
                                    SOLID WOOD CRAFTSMANSHIP
                                </span>
                            </div>

                            <h1 className="font-serif text-5xl leading-[1.12] tracking-tight md:text-6xl lg:text-7xl">
                                Furniture that
                                <br />
                                <span className="italic text-[#D9B991]">feels like</span>
                                <br />
                                home.
                            </h1>

                            <p className="mt-7 max-w-md text-sm leading-7 text-white/80 md:text-base">
                                Built from kiln-dried Gmelina and Mahogany wood—shop ready-made
                                pieces or tailor dimensions, wood finishes, and details to fit your space.
                            </p>

                            <div className="mt-10 flex flex-wrap gap-4">
                                <Link
                                    href={route('shop.index')}
                                    className="inline-flex items-center gap-3 bg-[#D4B48A] px-7 py-4 text-xs font-semibold tracking-wider text-[#30251D] transition hover:bg-white"
                                >
                                    EXPLORE COLLECTION
                                    <ArrowUpRightIcon className="h-4 w-4" />
                                </Link>

                                <a
                                    href="#customizer"
                                    className="inline-flex items-center gap-2 border border-white/50 px-7 py-4 text-xs font-semibold tracking-wider text-white transition hover:bg-white hover:text-[#30251D]"
                                >
                                    CUSTOMIZE A PIECE
                                </a>
                            </div>
                        </div>

                        <div className="absolute bottom-8 right-8 hidden items-center gap-4 text-white/80 md:flex">
                            <span className="text-[10px] tracking-[0.3em]">
                                MADE TO ORDER · GMELINA & MAHOGANY
                            </span>
                            <span className="h-px w-14 bg-white/60" />
                        </div>
                    </div>
                </section>

                {/* ─── PHILOSOPHY / ABOUT ─── */}
                <section id="about" className="mx-auto max-w-[1400px] px-6 py-20 lg:px-12">
                    <div className="grid gap-12 md:grid-cols-2 md:items-center">
                        <div>
                            <span className="text-[10px] font-semibold tracking-[0.3em] text-[#9B7956]">
                                OUR PHILOSOPHY
                            </span>
                            <h2 className="mt-5 font-serif text-4xl leading-tight md:text-5xl">
                                Designed with purpose.
                                <br />
                                <span className="italic text-[#9B7956]">Built to endure.</span>
                            </h2>
                        </div>

                        <div>
                            <p className="max-w-lg text-sm leading-8 text-[#6E655C]">
                                Every piece begins with seasoned hardwood, honest joinery, and hand-sanded
                                finishes. Choose from our curated catalog or configure custom proportions
                                and stains built directly by our workshop carpenters.
                            </p>
                            <div className="mt-7 flex flex-wrap items-center gap-8">
                                <div>
                                    <p className="font-serif text-2xl text-[#493729]">100%</p>
                                    <p className="text-[11px] tracking-wider text-[#81776D]">
                                        SOLID HARDWOOD
                                    </p>
                                </div>
                                <div className="h-8 w-px bg-[#DDD5C7]" />
                                <div>
                                    <p className="font-serif text-2xl text-[#493729]">Custom</p>
                                    <p className="text-[11px] tracking-wider text-[#81776D]">
                                        FINISHES & SIZING
                                    </p>
                                </div>
                                <div className="h-8 w-px bg-[#DDD5C7]" />
                                <div>
                                    <p className="font-serif text-2xl text-[#493729]">Direct</p>
                                    <p className="text-[11px] tracking-wider text-[#81776D]">
                                        WORKSHOP DELIVERY
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ─── CATEGORIES ─── */}
                <section id="categories" className="border-y border-[#EAE5DC] bg-[#F1EDE6] py-20">
                    <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
                        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
                            <div>
                                <span className="text-[10px] font-semibold tracking-[0.3em] text-[#9B7956]">
                                    BROWSE BY ROOM
                                </span>
                                <h2 className="mt-3 font-serif text-4xl">Explore Collections</h2>
                            </div>
                            <Link
                                href={route('shop.index')}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-[#795A3F] hover:text-[#493729]"
                            >
                                VIEW ALL COLLECTIONS <ArrowRightIcon className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            {displayCategories.map((category) => (
                                <Link
                                    key={category.name}
                                    href={route('shop.index', category.slug ? { category: category.slug } : {})}
                                    className="group relative h-64 overflow-hidden rounded-sm bg-[#D8D0C4] md:h-80"
                                >
                                    <img
                                        src={category.image}
                                        alt={category.name}
                                        className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                                    <div className="absolute bottom-6 left-6 right-5 flex items-end justify-between text-white">
                                        <div>
                                            <span className="block font-serif text-xl md:text-2xl">
                                                {category.name}
                                            </span>
                                            {category.count && (
                                                <span className="mt-1 block text-[11px] text-white/75">
                                                    {category.count}
                                                </span>
                                            )}
                                        </div>
                                        <ArrowUpRightIcon className="h-5 w-5 shrink-0 transition group-hover:-translate-y-1 group-hover:translate-x-1" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ─── FEATURED PRODUCTS ─── */}
                <section className="mx-auto max-w-[1400px] px-6 py-24 lg:px-12">
                    <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
                        <div>
                            <span className="text-[10px] font-semibold tracking-[0.3em] text-[#9B7956]">
                                SELECTED FOR YOU
                            </span>
                            <h2 className="mt-3 font-serif text-4xl md:text-5xl">
                                Featured Pieces
                            </h2>
                            <p className="mt-3 text-sm text-[#81776D]">
                                Signature silhouettes crafted in warm natural wood tones.
                            </p>
                        </div>

                        <Link
                            href={route('shop.index')}
                            className="inline-flex items-center gap-2 border-b border-[#493729] pb-2 text-xs font-semibold tracking-widest hover:text-[#795A3F]"
                        >
                            VIEW ALL PRODUCTS <ArrowUpRightIcon className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
                        {displayProducts.map((product) => {
                            const productHref = product.slug
                                ? route('shop.show', product.slug)
                                : route('shop.index');

                            return (
                                <Link
                                    key={product.id || product.name}
                                    href={productHref}
                                    className="group"
                                >
                                    <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-[#EAE5DC]">
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                        />
                                        <span className="absolute left-3 top-3 bg-[#F8F6F2]/95 px-3 py-1.5 text-[9px] font-semibold tracking-widest text-[#493729]">
                                            {product.customizable ? 'CUSTOMIZABLE' : 'FEATURED'}
                                        </span>
                                        <div className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-3 items-center justify-center rounded-full bg-[#F8F6F2] text-[#493729] opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                                            <ArrowUpRightIcon className="h-5 w-5" />
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-[9px] font-semibold tracking-[0.2em] text-[#9B8872]">
                                                {product.category}
                                            </p>
                                            <h3 className="mt-1.5 font-serif text-lg transition group-hover:text-[#795A3F] md:text-xl">
                                                {product.name}
                                            </h3>
                                            {product.wood && (
                                                <p className="mt-1 text-xs text-[#81776D]">
                                                    {product.wood}
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-sm font-semibold text-[#795A3F] tabular-nums">
                                            {typeof product.price === 'number'
                                                ? formatPHP(product.price)
                                                : product.price}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* ─── CUSTOMIZATION BANNER ─── */}
                <section id="customizer" className="mx-5 mb-20 lg:mx-12">
                    <div className="mx-auto max-w-[1400px] overflow-hidden rounded-md bg-[#493729]">
                        <div className="grid md:grid-cols-2">
                            <div className="flex flex-col justify-center px-8 py-16 text-white lg:px-20 lg:py-24">
                                <div className="flex items-center gap-2 text-[#D4B48A]">
                                    <SparklesIcon className="h-5 w-5" />
                                    <span className="text-[10px] font-semibold tracking-[0.3em]">
                                        INTERACTIVE STUDIO
                                    </span>
                                </div>

                                <h2 className="mt-6 font-serif text-4xl leading-tight md:text-5xl">
                                    Your vision.
                                    <br />
                                    <span className="italic text-[#D4B48A]">Your furniture.</span>
                                </h2>

                                <p className="mt-6 max-w-md text-sm leading-7 text-white/75">
                                    Preview wood species, tabletop profiles, cabinet styles, and
                                    varnish finishes in real time before our craftsmen build your piece.
                                </p>

                                <div className="mt-6 flex flex-wrap gap-3 text-xs text-[#E3C9A8]">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                                        <SwatchIcon className="h-3.5 w-3.5" /> Gmelina & Mahogany
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                                        Custom Dimensions
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                                        Live Preview
                                    </span>
                                </div>

                                <Link
                                    href={route('shop.index')}
                                    className="mt-9 inline-flex w-fit items-center gap-3 bg-[#D4B48A] px-7 py-4 text-xs font-semibold tracking-widest text-[#30251D] transition hover:bg-white"
                                >
                                    START CUSTOMIZING <ArrowUpRightIcon className="h-4 w-4" />
                                </Link>
                            </div>

                            <div className="min-h-[320px]">
                                <img
                                    src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1100"
                                    alt="Custom handcrafted wooden bedroom furniture"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ─── BENEFITS ─── */}
                <section className="border-y border-[#EAE5DC] py-16">
                    <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-6 sm:grid-cols-3 lg:px-12">
                        {[
                            {
                                icon: CubeIcon,
                                title: 'Workshop Craftsmanship',
                                text: 'Precision carpentry, hand-sanding, and smooth varnish finishes on every build.',
                            },
                            {
                                icon: ShieldCheckIcon,
                                title: 'Selected Hardwoods',
                                text: 'Responsibly sourced Gmelina and Mahogany built for decades of daily use.',
                            },
                            {
                                icon: TruckIcon,
                                title: 'Tracked Local Delivery',
                                text: 'Real-time order production milestones and scheduled doorstep delivery.',
                            },
                        ].map(({ icon: Icon, title, text }) => (
                            <div key={title} className="flex items-start gap-5">
                                <Icon className="h-8 w-8 shrink-0 text-[#9B7956]" />
                                <div>
                                    <h3 className="font-serif text-lg">{title}</h3>
                                    <p className="mt-2 text-xs leading-6 text-[#81776D]">{text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ─── FINAL CTA ─── */}
                <section className="px-6 py-24 text-center">
                    <span className="text-[10px] font-semibold tracking-[0.3em] text-[#9B7956]">
                        MAKE YOUR SPACE YOUR OWN
                    </span>
                    <h2 className="mx-auto mt-5 max-w-2xl font-serif text-4xl leading-tight md:text-5xl">
                        Find the piece that makes it feel like home.
                    </h2>
                    <Link
                        href={route('shop.index')}
                        className="mt-9 inline-flex items-center gap-3 bg-[#493729] px-9 py-4 text-xs font-semibold tracking-widest text-white transition hover:bg-[#795A3F]"
                    >
                        EXPLORE THE COLLECTION <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                </section>

                {/* ─── FOOTER ─── */}
                <footer className="bg-[#29231D] px-6 py-12 text-white lg:px-12">
                    <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-10 md:flex-row">
                        <div>
                            <div className="flex items-center gap-3">
                                <ApplicationLogo className="h-9 w-auto" />
                                <span className="text-lg font-semibold tracking-[0.15em]">FMS</span>
                            </div>
                            <p className="mt-4 max-w-xs text-xs leading-6 text-white/55">
                                Thoughtfully crafted solid wood furniture and custom pieces made to order.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-12">
                            <div>
                                <h4 className="text-[10px] font-semibold tracking-[0.2em] text-[#D4B48A]">
                                    EXPLORE
                                </h4>
                                <Link
                                    href={route('shop.index')}
                                    className="mt-5 block text-xs text-white/65 hover:text-white"
                                >
                                    Shop Collection
                                </Link>
                                <a
                                    href="#categories"
                                    className="mt-3 block text-xs text-white/65 hover:text-white"
                                >
                                    Browse Categories
                                </a>
                                <a
                                    href="#customizer"
                                    className="mt-3 block text-xs text-white/65 hover:text-white"
                                >
                                    Custom Furniture
                                </a>
                            </div>

                            <div>
                                <h4 className="text-[10px] font-semibold tracking-[0.2em] text-[#D4B48A]">
                                    ACCOUNT
                                </h4>
                                {auth?.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="mt-5 block text-xs text-white/65 hover:text-white"
                                    >
                                        My Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('login')}
                                            className="mt-5 block text-xs text-white/65 hover:text-white"
                                        >
                                            Log In
                                        </Link>
                                        <Link
                                            href={route('register')}
                                            className="mt-3 block text-xs text-white/65 hover:text-white"
                                        >
                                            Create Account
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mx-auto mt-12 max-w-[1400px] border-t border-white/10 pt-6 text-center text-[10px] tracking-wider text-white/40 md:text-left">
                        © {new Date().getFullYear()} FMS FURNITURE STUDIO. ALL RIGHTS RESERVED.
                    </div>
                </footer>
            </div>
        </>
    );
}
