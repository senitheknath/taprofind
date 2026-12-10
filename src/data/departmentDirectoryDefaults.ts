export interface DepartmentDefaultMetadata {
  name: string;
  address: string;
  website: string;
  hotline: string;
  email: string;
}

/**
 * Verified official headquarters locations and contact metadata for Sri Lankan
 * government departments. Firestore / Admin Dashboard values always take precedence
 * whenever populated; these defaults ensure every department detail screen still
 * displays its verified official location and directions link out of the box.
 */
export const DEFAULT_DEPARTMENT_METADATA = new Map<string, DepartmentDefaultMetadata>([
  [
    'ag_cea',
    {
      name: 'Central Environmental Authority',
      address: '"Parisara Piyasa", No. 104, Denzil Kobbekaduwa Mawatha, Battaramulla',
      website: 'https://www.cea.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_ceb',
    {
      name: 'Ceylon Electricity Board',
      address: 'No. 50, Sir Chittampalam A. Gardiner Mawatha, Colombo 02',
      website: 'https://www.ceb.lk/',
      hotline: '1987',
      email: '',
    },
  ],
  [
    'ag_consular',
    {
      name: 'Ministry of Foreign Affairs, Foreign Employment and Tourism',
      address: 'Republic Building, Sir Baron Jayatilaka Mawatha, Colombo 01',
      website: 'https://www.mfa.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_customs',
    {
      name: 'Sri Lanka Customs',
      address: 'Customs Headquarters, No. 40, Main Street, Colombo 11',
      website: 'https://www.customs.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_dmt',
    {
      name: 'Department of Motor Traffic',
      address: 'No. 341, Elvitigala Mawatha, Narahenpita, Colombo 05',
      website: 'https://dmt.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_drc',
    {
      name: 'Department of the Registrar of Companies',
      address: '"Samagam Medura", No. 400, D. R. Wijewardena Mawatha, Colombo 10',
      website: 'https://drc.gov.lk/',
      hotline: '0112444333',
      email: '',
    },
  ],
  [
    'ag_drp',
    {
      name: 'Department for Registration of Persons',
      address: '"Suhurupaya", Sri Subhuthipura Road, Battaramulla',
      website: 'https://drp.gov.lk/',
      hotline: '',
      email: 'info@drp.lk',
    },
  ],
  [
    'ag_dtet',
    {
      name: 'Department of Technical Education and Training',
      address: 'Olcott Mawatha, Colombo 10',
      website: 'https://dtet.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_elections',
    {
      name: 'Election Commission of Sri Lanka',
      address: 'No. 02, Sarana Mawatha, Rajagiriya',
      website: 'https://elections.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_epf',
    {
      name: 'Employees’ Provident Fund, Central Bank of Sri Lanka',
      address: 'Central Bank of Sri Lanka, No. 30, Janadhipathi Mawatha, Colombo 01',
      website: 'https://epf.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_etf',
    {
      name: 'Employees’ Trust Fund Board',
      address: '19th–23rd Floors, "Mehewara Piyesa", Kirula Road, Narahenpita, Colombo 05',
      website: 'https://etfb.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_examinations',
    {
      name: 'Department of Examinations',
      address: 'Pelawatta, Battaramulla',
      website: 'https://doenets.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_hc_london',
    {
      name: 'High Commission of Sri Lanka in London',
      address: '13 Hyde Park Gardens, London W2 2LU, United Kingdom',
      website: 'https://www.hc-london.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_health',
    {
      name: 'Ministry of Health and Mass Media',
      address: 'Suwasiripaya, 385 Rev. Baddegama Wimalawansa Thero Mawatha, Colombo 10',
      website: 'https://www.health.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_icta',
    {
      name: 'Information and Communication Technology Agency of Sri Lanka',
      address: 'No. 490, R. A. De Mel Mawatha, Colombo 03',
      website: 'https://www.icta.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_immigration',
    {
      name: 'Department of Immigration and Emigration',
      address: '"Suhurupaya", Sri Subhuthipura Road, Battaramulla',
      website: 'https://www.immigration.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_ird',
    {
      name: 'Inland Revenue Department',
      address: 'Sir Chittampalam A. Gardiner Mawatha, Colombo 02',
      website: 'https://www.ird.gov.lk/',
      hotline: '1944',
      email: '',
    },
  ],
  [
    'ag_justice',
    {
      name: 'Ministry of Justice and National Integration',
      address: 'No. 19, Sri Sangaraja Mawatha, Colombo 10',
      website: 'https://www.moj.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_labour',
    {
      name: 'Department of Labour',
      address: '"Mehewara Piyesa", Kirula Road, Narahenpita, Colombo 05',
      website: 'https://labourdept.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_nccp',
    {
      name: 'National Cancer Control Programme',
      address: 'Public Health Complex, No. 555/5, Elvitigala Mawatha, Narahenpita, Colombo 05',
      website: 'https://www.nccp.health.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_ntmi',
    {
      name: 'National Transport Medical Institute',
      address: '170 High Level Road, Nugegoda',
      website: 'https://ntmi.lk/',
      hotline: '',
      email: 'ntmi@sltnet.lk',
    },
  ],
  [
    'ag_nwsdb',
    {
      name: 'National Water Supply and Drainage Board',
      address: 'Head Office, Galle Road, Ratmalana',
      website: 'https://www.waterboard.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_railways',
    {
      name: 'Sri Lanka Railways',
      address: 'Olcott Mawatha, Colombo 10',
      website: 'https://www.railway.gov.lk/web/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_rgd',
    {
      name: 'Registrar General’s Department',
      address: 'No. 234/A3, Denzil Kobbekaduwa Mawatha, Battaramulla',
      website: 'https://www.rgd.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_rti',
    {
      name: 'Right to Information Commission of Sri Lanka',
      address: 'Room Nos. 203–204, Block 2, BMICH, Bauddhaloka Mawatha, Colombo 07',
      website: 'https://rticommission.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_slbfe',
    {
      name: 'Sri Lanka Bureau of Foreign Employment',
      address: 'No. 234, Denzil Kobbekaduwa Mawatha, Koswatta, Battaramulla',
      website: 'https://www.slbfe.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_uda',
    {
      name: 'Urban Development Authority',
      address: '6th, 7th & 9th Floors, "Sethsiripaya", Battaramulla',
      website: 'https://www.uda.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_ugc',
    {
      name: 'University Grants Commission',
      address: 'No. 20, Ward Place, Colombo 07',
      website: 'https://www.ugc.ac.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_vta',
    {
      name: 'Vocational Training Authority of Sri Lanka',
      address: '"Nipunatha Piyasa", No. 354/2, Elvitigala Mawatha, Narahenpita, Colombo 05',
      website: 'https://www.vtasl.gov.lk/',
      hotline: '',
      email: '',
    },
  ],
  [
    'ag_wbb',
    {
      name: 'Welfare Benefits Board',
      address: '4th Floor, J.R. Jayawardena Centre, No. 191, Srimath Anagarika Dharmapala Mawatha, Colombo 07',
      website: 'https://www.wbb.gov.lk/',
      hotline: '1924',
      email: '',
    },
  ],
]);
