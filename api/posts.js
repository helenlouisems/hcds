// /api/posts?limit=3 · últimos textos do blog em JSON (usado na home)
import {query, POST_FIELDS, dataBR} from './_sanity.js';

export default async function handler(req, res) {
  const limit = Math.min(Math.max(parseInt(req.query.limit || '3', 10) || 3, 1), 12);
  try {
    const posts = await query(`*[_type == "post" && defined(slug.current) && publicadoEm <= now()] | order(publicadoEm desc)[0...$n]{${POST_FIELDS}}`, {n: limit});
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).json({posts: (posts || []).map((p) => ({...p, data: dataBR(p.publicadoEm)}))});
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.status(200).json({posts: [], erro: 'indisponível'});
  }
}
