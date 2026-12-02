# safe-image-uploads Specification

## Purpose
TBD - created by archiving change pre-deploy-security-hardening. Update Purpose after archive.
## Requirements
### Requirement: Stored images are re-encoded (pre-deploy-security-hardening FR-10)
Every author photo and poem illustration the app stores SHALL be re-encoded on the server first: EXIF orientation applied, then no EXIF or other embedded metadata, no bytes after the image, PNG kept PNG and JPEG kept JPEG. A file that cannot be decoded, exceeds 50 million pixels, or would take more than 200 million bytes once decoded (width × height × channels × bytes per sample) SHALL be refused with the existing invalid-file failure, and a result above the bucket's size limit with the existing too-large failure; nothing is stored then.

#### Scenario: JPEG with GPS
- **GIVEN** a JPEG with GPS EXIF
- **WHEN** an author uploads it as a photo or an illustration
- **THEN** the stored object has no EXIF

#### Scenario: Rotated photo
- **GIVEN** a JPEG whose EXIF orientation says it is rotated
- **WHEN** it is uploaded
- **THEN** the stored pixels are upright and no orientation tag remains

#### Scenario: Trailing payload
- **GIVEN** a PNG with extra bytes after its end
- **WHEN** it is uploaded
- **THEN** the stored PNG does not contain them

#### Scenario: Small file, huge in memory
- **GIVEN** a 16-bit image within 50 million pixels that would take more than 200 million bytes decoded
- **WHEN** it is uploaded
- **THEN** the invalid-file failure shows and Storage holds nothing new

#### Scenario: Broken file
- **GIVEN** a file with a PNG signature and no decodable image
- **WHEN** it is uploaded
- **THEN** the invalid-file failure shows and Storage holds nothing new

### Requirement: Bounded objects per author folder (pre-deploy-security-hardening FR-11)
The database SHALL refuse an upload into an author's folder that would exceed the cap: 3 objects in `author-photos`; in `poem-illustrations`, the author's poem count plus 2. That is one image for the profile and one per poem, plus two spare places: one for the incoming file of a replacement, one for an old file whose removal failed. The cap SHALL apply to direct Storage API calls, to uploads through signed upload URLs and to parallel uploads. A refusal SHALL tell nothing about another author's folder. The app's normal create, edit and replace flows SHALL stay within it.

Only the plain single-request upload SHALL add an object to these two buckets: a resumable upload and a signed upload URL SHALL be refused at their start, and the S3 protocol SHALL be off, since an unfinished upload of those kinds holds bytes that no object row counts.

#### Scenario: Direct upload past the cap
- **GIVEN** an author photo folder holding 3 objects
- **WHEN** its owner uploads another with the Storage API
- **THEN** the upload is refused

#### Scenario: Parallel uploads
- **GIVEN** an empty author photo folder
- **WHEN** its owner sends many uploads at once
- **THEN** the folder holds at most 3 objects

#### Scenario: Resumable upload or signed upload URL
- **GIVEN** an author with room in their folder
- **WHEN** they start a resumable upload, or ask for a signed upload URL, into it
- **THEN** it is refused and nothing is stored

#### Scenario: Another author's folder
- **GIVEN** a signed-in user and another author's folder at its cap
- **WHEN** they try to upload into it
- **THEN** the refusal is the same as for a folder with room

#### Scenario: Below the cap
- **GIVEN** a folder with one photo
- **WHEN** the owner replaces it in the app
- **THEN** the replacement succeeds

#### Scenario: Refusal in the app
- **GIVEN** a folder at its cap
- **WHEN** the owner uploads through the app
- **THEN** the existing save failure shows and the profile or poem is unchanged

