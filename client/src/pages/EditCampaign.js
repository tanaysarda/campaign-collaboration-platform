import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CreateCampaign from './CreateCampaign';

const EditCampaign = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    <CreateCampaign campaignId={id} />
  );
};

export default EditCampaign;