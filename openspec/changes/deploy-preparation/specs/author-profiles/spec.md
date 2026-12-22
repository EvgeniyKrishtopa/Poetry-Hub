# Spec Delta

## MODIFIED Requirements

### Requirement: Photo validation (FR-8)
A photo SHALL be a PNG or JPEG file of at most 4 × 1024 × 1024 bytes, typed by its content, not its name or declared type. The browser SHALL check this when the file is chosen and before sending, and on a violation show the field error and send nothing. The server SHALL repeat the check; a violation there is the same field error, with nothing uploaded. (deploy-preparation FR-1: the limit was 5 × 1024 × 1024; it is lowered so that the largest allowed photo, with the rest of its request, fits the host's 4.5 MB request limit. The photo bucket's own 5 MiB limit stays.)

#### Scenario: Too large, caught before sending
- **GIVEN** a JPEG of 4.5 × 1024 × 1024 bytes
- **WHEN** the reader chooses it as the photo
- **THEN** an error under photo reads "Файл должен быть не больше 4 МБ."
- **AND** no request was sent and nothing was uploaded

#### Scenario: At the limit (deploy-preparation FR-1)
- **GIVEN** a valid PNG of exactly 4 × 1024 × 1024 bytes whose re-encoded copy is at most that size
- **WHEN** the reader chooses it and saves it as the photo
- **THEN** neither the browser's nor the server's check refuses it for its size, and it is stored

#### Scenario: Re-encoded copy over the limit (deploy-preparation FR-1)
- **GIVEN** a valid photo of at most 4 × 1024 × 1024 bytes whose re-encoded copy is larger than that
- **WHEN** it is saved as the photo
- **THEN** an error under photo reads "Файл должен быть не больше 4 МБ." and nothing is uploaded, since every stored
  image is within the limit (owner, 2026-12-22)

#### Scenario: Wrong type, caught before sending
- **GIVEN** a GIF file renamed to `photo.png`
- **WHEN** the reader chooses it as the photo
- **THEN** an error under photo reads "Допустимы только изображения PNG или JPEG."
- **AND** no request was sent

#### Scenario: Server repeats the check
- **GIVEN** the photo action is called directly with a GIF disguised as a PNG, or a file of 4 × 1024 × 1024 + 1 bytes
- **WHEN** it runs
- **THEN** it returns the matching field error and nothing is uploaded

#### Scenario: Valid PNG
- **GIVEN** a 2 MB PNG
- **WHEN** it is saved as the photo
- **THEN** it is stored and the photo field shows it

#### Scenario: Stored type follows the content (FR-8, added by defect fix)
- **GIVEN** a valid JPEG sent with a declared type of `image/png`
- **WHEN** it is saved as the photo
- **THEN** it is stored with a `.jpg` name and served with content type `image/jpeg`
- **AND** the client's declared type is not passed to Storage

