// types.ts
export interface Species {
  scientific_name: string;
  common_name?: string;
  category: string;
  imageUrl?: string;
}

export interface SpeciesDetails {
  kingdom: string;
  phylum: string;
  class: string;
  order: string;
  family: string;
  genus: string;
  scientificName: string;
  vernacularNames: Array<{
    vernacularName: string;
    language?: string;
  }>;
  distribution: string;
  habitat: string;
}

export interface ImageMetadata {
  sourceName: string;
  creator?: string;
  license?: string;
}

// api.ts
import axios from 'axios';

// Fetch from Wikimedia Commons
export const fetchFromWikimediaCommons = async (scientificName: string) => {
  try {
    const response = await axios.get('https://commons.wikimedia.org/w/api.php', {
      params: {
        action: 'query',
        list: 'search',
        srsearch: `${scientificName} haswbstatement:P275=Q14946043`,  // CC BY-SA 4.0
        srnamespace: 6, // File namespace
        format: 'json',
        origin: '*'
      }
    });

    if (response.data.query.search.length > 0) {
      const title = response.data.query.search[0].title;
      const imageInfoResponse = await axios.get('https://commons.wikimedia.org/w/api.php', {
        params: {
          action: 'query',
          titles: title,
          prop: 'imageinfo',
          iiprop: 'url|user|extmetadata',
          iiurlwidth: 800,
          format: 'json',
          origin: '*'
        }
      });

      const pages = Object.values(imageInfoResponse.data.query.pages);
      if (pages.length > 0 && pages[0].imageinfo) {
        const imageInfo = pages[0].imageinfo[0];
        return {
          url: imageInfo.thumburl,
          metadata: {
            sourceName: 'Wikimedia Commons',
            creator: imageInfo.user,
          }
        };
      }
    }
    return null;
  } catch (error) {
    console.error('Error fetching from Wikimedia:', error);
    return null;
  }
};

// Fetch from GBIF
export const fetchFromGBIF = async (scientificName: string) => {
  try {
    const response = await axios.get(`https://api.gbif.org/v1/species/search`, {
      params: {
        q: scientificName,
        limit: 1
      }
    });

    if (response.data.results.length > 0) {
      const speciesKey = response.data.results[0].key;
      const mediaResponse = await axios.get(`https://api.gbif.org/v1/species/${speciesKey}/media`);

      const image = mediaResponse.data.results.find(m => m.type === 'StillImage' && m.license);

      if (image) {
        return {
          url: image.identifier,
          metadata: {
            sourceName: 'GBIF',
            creator: image.creator,
          }
        };
      }
    }
    return null;
  } catch (error) {
    console.error('Error fetching from GBIF:', error);
    return null;
  }
};

// Fetch from iNaturalist
export const fetchFromiNaturalist = async (scientificName: string) => {
  try {
    const response = await axios.get(`https://api.inaturalist.org/v1/taxa`, {
      params: {
        q: scientificName,
        limit: 1
      }
    });

    if (response.data.results.length > 0 && response.data.results[0].default_photo) {
      const photo = response.data.results[0].default_photo;
      return {
        url: photo.medium_url,
        metadata: {
          sourceName: 'iNaturalist',
          creator: photo.attribution,
        }
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching from iNaturalist:', error);
    return null;
  }
};

// Fetch species details from GBIF
export const fetchSpeciesDetails = async (scientificName: string): Promise<SpeciesDetails> => {
  try {
    const response = await axios.get(`https://api.gbif.org/v1/species/match`, {
      params: {
        name: scientificName,
        strict: true
      }
    });

    if (response.data?.usageKey) {
      const speciesKey = response.data.usageKey;
      const [speciesInfo, vernacularNames] = await Promise.all([
        axios.get(`https://api.gbif.org/v1/species/${speciesKey}`),
        axios.get(`https://api.gbif.org/v1/species/${speciesKey}/vernacularNames`)
      ]);

      return {
        kingdom: speciesInfo.data.kingdom || 'Unknown',
        phylum: speciesInfo.data.phylum || 'Unknown',
        class: speciesInfo.data.class || 'Unknown',
        order: speciesInfo.data.order || 'Unknown',
        family: speciesInfo.data.family || 'Unknown',
        genus: speciesInfo.data.genus || 'Unknown',
        scientificName: speciesInfo.data.scientificName || scientificName,
        vernacularNames: vernacularNames.data.results || [],
        distribution: speciesInfo.data.distribution || 'Distribution information not available',
        habitat: speciesInfo.data.habitat || 'Habitat information not available'
      };
    }
    throw new Error('Species not found');
  } catch (error) {
    console.error('Error fetching species details:', error);
    return {
      kingdom: 'Unknown',
      phylum: 'Unknown',
      class: 'Unknown',
      order: 'Unknown',
      family: 'Unknown',
      genus: 'Unknown',
      scientificName: scientificName,
      vernacularNames: [],
      distribution: 'Distribution information not available',
      habitat: 'Habitat information not available'
    };
  }
};

// Fetch species image from multiple sources
export const fetchSpeciesImage = async (scientificName: string) => {
  const sources = [
    { fetch: fetchFromWikimediaCommons, name: 'Wikimedia Commons' },
    { fetch: fetchFromGBIF, name: 'GBIF' },
    { fetch: fetchFromiNaturalist, name: 'iNaturalist' }
  ];

  for (const source of sources) {
    try {
      const result = await source.fetch(scientificName);
      if (result?.url) {
        return {
          url: result.url,
          metadata: {
            ...result.metadata,
            sourceName: source.name
          }
        };
      }
    } catch (error) {
      console.error(`Error fetching from ${source.name}:`, error);
      continue;
    }
  }

  return {
    url: '/api/placeholder/800/400',
    metadata: null
  };
};